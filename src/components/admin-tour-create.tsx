import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createToursByAdmin } from "@/lib/admin.functions";
import { validateNewTour } from "@/lib/tour-create";
import { THEMES } from "@/lib/tours";
import { isAssignedSeatLayout, SEAT_LAYOUT_LABEL, seatCountForLayout, type SeatLayout } from "@/lib/seat-map";

type Point = { place: string; address: string; departTime: string };
const emptyPoint = (): Point => ({ place: "", address: "", departTime: "" });

export function AdminTourCreate({ code, onCreated }: { code: string; onCreated?: (title: string) => void }) {
  const create = useServerFn(createToursByAdmin);
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState<string>(THEMES[0]);
  const [region, setRegion] = useState("");
  const [summary, setSummary] = useState("");
  const [price, setPrice] = useState("");
  const [seats, setSeats] = useState("40");
  const [minCount, setMinCount] = useState("10");
  const [seatLayout, setSeatLayout] = useState<SeatLayout>("free");
  const [seatSurchargeFront, setSeatSurchargeFront] = useState("0");
  const [seatSurchargeSingle, setSeatSurchargeSingle] = useState("0");
  const [seatDiscountRear, setSeatDiscountRear] = useState("0");
  const [childPrice, setChildPrice] = useState("");
  const [dates, setDates] = useState<string[]>([""]);
  const [points, setPoints] = useState<Point[]>([emptyPoint()]);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ id: string; departDate: string }[]>([]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
    const totalSeats = seatCountForLayout(seatLayout, Number(seats));
    const errors = validateNewTour(
      { title, region, price: Number(price), totalSeats, dates, boardingPlaces: points.map((p) => p.place) },
      today,
    );
    if (errors.length) { toast.error(errors[0]); return; }
    setSaving(true);
    try {
      const result = await create({
        data: {
          code: code.trim(), title, theme, region, summary,
          price: Number(price), totalSeats, minDepartureCount: Number(minCount) || 0,
          seatLayout,
          seatSurchargeFront: Number(seatSurchargeFront) || 0,
          seatSurchargeSingle: Number(seatSurchargeSingle) || 0,
          seatDiscountRear: isAssignedSeatLayout(seatLayout) ? Number(seatDiscountRear) || 0 : 0,
          childPrice: childPrice ? Number(childPrice) : null,
          dates: dates.filter(Boolean), points,
        },
      });
      setCreated(result);
      // 방금 만든 투어의 콘텐츠(사진·코스) 편집 화면으로 바로 이어집니다.
      onCreated?.(title.trim());
      toast.success(`${result.length}개 회차가 등록됐어요. 이어서 사진과 코스를 입력해 주세요.`);
      setTitle(""); setRegion(""); setSummary(""); setPrice(""); setDates([""]); setPoints([emptyPoint()]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "등록하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  const field = "h-12 text-base";

  return (
    <section className="mt-10 space-y-4">
      <h2 className="text-2xl">새 투어 등록</h2>
      <form onSubmit={submit} className="space-y-5 rounded-2xl bg-card p-6 shadow-soft">
        <div><Label htmlFor="nt-title">제목</Label><Input id="nt-title" className={field} value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="nt-theme">테마</Label>
            <select id="nt-theme" className="h-12 w-full rounded-md border border-input bg-background px-3 text-base" value={theme} onChange={(e) => setTheme(e.target.value)}>
              {THEMES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div><Label htmlFor="nt-region">지역</Label><Input id="nt-region" className={field} value={region} maxLength={50} onChange={(e) => setRegion(e.target.value)} /></div>
        </div>
        <div><Label htmlFor="nt-summary">한 줄 소개</Label><Input id="nt-summary" className={field} value={summary} maxLength={200} onChange={(e) => setSummary(e.target.value)} /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><Label htmlFor="nt-price">가격(원)</Label><Input id="nt-price" className={field} type="number" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
          <div>
            <Label htmlFor="nt-seats">좌석수</Label>
            <Input id="nt-seats" className={field} type="number" inputMode="numeric" value={isAssignedSeatLayout(seatLayout) ? "28" : seats} disabled={isAssignedSeatLayout(seatLayout)} onChange={(e) => setSeats(e.target.value)} />
          </div>
          <div><Label htmlFor="nt-min">최소 출발 인원</Label><Input id="nt-min" className={field} type="number" inputMode="numeric" value={minCount} onChange={(e) => setMinCount(e.target.value)} /></div>
        </div>

        <fieldset className="space-y-3 rounded-xl border border-border p-4">
          <legend className="px-1 text-base font-semibold">버스 좌석 배치</legend>
          <Label htmlFor="nt-seat-layout">운전석 기준 좌석 방향</Label>
          <select
            id="nt-seat-layout"
            className="h-12 w-full rounded-md border border-input bg-background px-3 text-base"
            value={seatLayout}
            onChange={(e) => {
              const next = e.target.value as SeatLayout;
              setSeatLayout(next);
              if (isAssignedSeatLayout(next)) setSeats("28");
            }}
          >
            {(Object.keys(SEAT_LAYOUT_LABEL) as SeatLayout[]).map((layout) => (
              <option key={layout} value={layout}>{SEAT_LAYOUT_LABEL[layout]}</option>
            ))}
          </select>
          <p className="text-sm leading-relaxed text-muted-foreground">
            1+2는 왼쪽 운전석 쪽이 1인석, 2+1은 왼쪽 운전석 쪽이 2인석이에요. 우등버스는 28석으로 등록돼요.
          </p>
          {isAssignedSeatLayout(seatLayout) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="nt-front-surcharge">맨 앞줄 추가요금(원)</Label><Input id="nt-front-surcharge" className={field} inputMode="numeric" value={seatSurchargeFront} onChange={(e) => setSeatSurchargeFront(e.target.value.replace(/[^0-9]/g, ""))} /></div>
              <div><Label htmlFor="nt-single-surcharge">1인석 추가요금(원)</Label><Input id="nt-single-surcharge" className={field} inputMode="numeric" value={seatSurchargeSingle} onChange={(e) => setSeatSurchargeSingle(e.target.value.replace(/[^0-9]/g, ""))} /></div>
              <div className="sm:col-span-2"><Label htmlFor="nt-rear-discount">맨 뒷줄(25~28번) 할인금(원)</Label><Input id="nt-rear-discount" className={field} inputMode="numeric" value={seatDiscountRear} onChange={(e) => setSeatDiscountRear(e.target.value.replace(/[^0-9]/g, ""))} /></div>
            </div>
          )}
          <div><Label htmlFor="nt-child-price">어린이 요금(원, 선택)</Label><Input id="nt-child-price" className={field} inputMode="numeric" placeholder="비우면 어린이 요금 없음" value={childPrice} onChange={(e) => setChildPrice(e.target.value.replace(/[^0-9]/g, ""))} /></div>
        </fieldset>

        <div className="space-y-2">
          <Label>출발일 (회차)</Label>
          {dates.map((d, i) => (
            <div key={i} className="flex gap-2">
              <Input aria-label={`${i + 1}회차 출발일`} className={field} type="date" value={d} onChange={(e) => setDates(dates.map((x, j) => (j === i ? e.target.value : x)))} />
              {dates.length > 1 && (
                <Button type="button" variant="ghost" size="icon" className="h-12 w-12" aria-label="회차 삭제" onClick={() => setDates(dates.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" className="h-12 w-full" onClick={() => setDates([...dates, ""])}><Plus className="h-4 w-4" />회차 추가</Button>
        </div>

        <div className="space-y-2">
          <Label>탑승지 (첫 번째가 집합 장소)</Label>
          {points.map((p, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_7rem_auto]">
              <Input aria-label={`탑승지 ${i + 1} 장소명`} placeholder="장소명 (예: 잠실역)" className={field} value={p.place} onChange={(e) => setPoints(points.map((x, j) => (j === i ? { ...x, place: e.target.value } : x)))} />
              <Input aria-label={`탑승지 ${i + 1} 주소`} placeholder="주소" className={field} value={p.address} onChange={(e) => setPoints(points.map((x, j) => (j === i ? { ...x, address: e.target.value } : x)))} />
              <Input aria-label={`탑승지 ${i + 1} 출발 시각`} type="time" className={field} value={p.departTime} onChange={(e) => setPoints(points.map((x, j) => (j === i ? { ...x, departTime: e.target.value } : x)))} />
              {points.length > 1 && (
                <Button type="button" variant="ghost" size="icon" className="h-12 w-12" aria-label="탑승지 삭제" onClick={() => setPoints(points.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" className="h-12 w-full" onClick={() => setPoints([...points, emptyPoint()])}><Plus className="h-4 w-4" />탑승지 추가</Button>
        </div>

        <Button type="submit" className="h-14 w-full text-base" disabled={saving}>{saving ? "저장 중..." : "투어 저장하기"}</Button>

        {created.length > 0 && (
          <div className="rounded-xl bg-secondary p-4 text-sm">
            <p className="font-medium">{created.length}개 회차가 등록됐어요. 아래 &lsquo;투어 콘텐츠 관리&rsquo;에서 사진과 코스를 이어서 입력해 주세요.</p>
            <ul className="mt-2 space-y-1">
              {created.map((t) => (
                <li key={t.id}><Link to="/tours/$tourId" params={{ tourId: t.id }} className="text-primary underline">{t.departDate} 상세 보기</Link></li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </section>
  );
}
