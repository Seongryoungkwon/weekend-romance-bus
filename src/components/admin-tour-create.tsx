import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, PlusCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createToursByAdmin } from "@/lib/admin.functions";
import { validateNewTour } from "@/lib/tour-create";
import { THEMES } from "@/lib/tours";
import {
  isAssignedSeatLayout,
  SEAT_LAYOUT_LABEL,
  seatCountForLayout,
  type SeatLayout,
} from "@/lib/seat-map";

type Point = { place: string; address: string; departTime: string };
const emptyPoint = (): Point => ({ place: "", address: "", departTime: "" });

const selectClass =
  "mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium shadow-2xs focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

export function AdminTourCreate({ onCreated }: { onCreated?: (title: string) => void }) {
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
      {
        title,
        region,
        price: Number(price),
        totalSeats,
        dates,
        boardingPlaces: points.map((p) => p.place),
      },
      today,
    );
    if (errors.length) {
      toast.error(errors[0]);
      return;
    }
    setSaving(true);
    try {
      const result = await create({
        data: {
          title,
          theme,
          region,
          summary,
          price: Number(price),
          totalSeats,
          minDepartureCount: Number(minCount) || 0,
          seatLayout,
          seatSurchargeFront: Number(seatSurchargeFront) || 0,
          seatSurchargeSingle: Number(seatSurchargeSingle) || 0,
          seatDiscountRear: isAssignedSeatLayout(seatLayout) ? Number(seatDiscountRear) || 0 : 0,
          childPrice: childPrice ? Number(childPrice) : null,
          dates: dates.filter(Boolean),
          points,
        },
      });
      setCreated(result);
      onCreated?.(title.trim());
      toast.success(`${result.length}개 회차가 등록됐어요. 이어서 사진과 코스를 입력해 주세요.`);
      setTitle("");
      setRegion("");
      setSummary("");
      setPrice("");
      setDates([""]);
      setPoints([emptyPoint()]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "등록하지 못했어요.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="border-b border-border pb-3.5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <PlusCircle className="h-5 w-5 text-primary" aria-hidden="true" />
          신규 투어 노선 · 다회차 일괄 개설
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          기본 요금·좌석 정책과 복수 출발일을 한 번에 개설한 뒤 상세 콘텐츠 편집으로 연결합니다.
        </p>
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4 tabular-nums">
        <div className="grid gap-3.5 sm:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Label htmlFor="nt-title">상품 제목</Label>
            <Input
              id="nt-title"
              className="mt-1.5"
              value={title}
              maxLength={100}
              placeholder="예: 가평 자라섬 & 아침고요수목원 당일투어"
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="nt-theme">카테고리 테마</Label>
            <select
              id="nt-theme"
              className={selectClass}
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              {THEMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="nt-region">운행 권역</Label>
            <Input
              id="nt-region"
              className="mt-1.5"
              value={region}
              maxLength={50}
              placeholder="예: 경기 가평"
              onChange={(e) => setRegion(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="nt-summary">한 줄 핵심 요약</Label>
          <Input
            id="nt-summary"
            className="mt-1.5"
            value={summary}
            maxLength={200}
            placeholder="목록 카드와 검색 결과에 노출되는 요약 문구"
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        <div className="grid gap-3.5 sm:grid-cols-3">
          <div>
            <Label htmlFor="nt-price">성인 1인 판매가 (원)</Label>
            <Input
              id="nt-price"
              className="mt-1.5"
              type="number"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="nt-seats">총 공급 좌석수</Label>
            <Input
              id="nt-seats"
              className="mt-1.5"
              type="number"
              inputMode="numeric"
              value={isAssignedSeatLayout(seatLayout) ? "28" : seats}
              disabled={isAssignedSeatLayout(seatLayout)}
              onChange={(e) => setSeats(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="nt-min">최소 출발 확정 인원</Label>
            <Input
              id="nt-min"
              className="mt-1.5"
              type="number"
              inputMode="numeric"
              value={minCount}
              onChange={(e) => setMinCount(e.target.value)}
            />
          </div>
        </div>

        <fieldset className="space-y-3 rounded-lg border border-border/80 bg-secondary/25 p-4">
          <legend className="px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
            버스 등급 · 좌석 요금제
          </legend>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <Label htmlFor="nt-seat-layout">좌석 배치 구조</Label>
              <select
                id="nt-seat-layout"
                className={selectClass}
                value={seatLayout}
                onChange={(e) => {
                  const next = e.target.value as SeatLayout;
                  setSeatLayout(next);
                  if (isAssignedSeatLayout(next)) setSeats("28");
                }}
              >
                {(Object.keys(SEAT_LAYOUT_LABEL) as SeatLayout[]).map((layout) => (
                  <option key={layout} value={layout}>
                    {SEAT_LAYOUT_LABEL[layout]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="nt-child-price">어린이 요금 (원, 선택)</Label>
              <Input
                id="nt-child-price"
                className="mt-1.5"
                inputMode="numeric"
                placeholder="비워두면 미운영"
                value={childPrice}
                onChange={(e) => setChildPrice(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
          </div>

          {isAssignedSeatLayout(seatLayout) && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="nt-front-surcharge">맨 앞줄 추가요금 (원)</Label>
                <Input
                  id="nt-front-surcharge"
                  className="mt-1"
                  inputMode="numeric"
                  value={seatSurchargeFront}
                  onChange={(e) => setSeatSurchargeFront(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>
              <div>
                <Label htmlFor="nt-single-surcharge">1인석 추가요금 (원)</Label>
                <Input
                  id="nt-single-surcharge"
                  className="mt-1"
                  inputMode="numeric"
                  value={seatSurchargeSingle}
                  onChange={(e) => setSeatSurchargeSingle(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>
              <div>
                <Label htmlFor="nt-rear-discount">맨 뒷줄 할인금 (원)</Label>
                <Input
                  id="nt-rear-discount"
                  className="mt-1"
                  inputMode="numeric"
                  value={seatDiscountRear}
                  onChange={(e) => setSeatDiscountRear(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>
            </div>
          )}
        </fieldset>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-border/80 bg-secondary/20 p-3.5">
            <Label>출발 일정 (복수 회차 개설 가능)</Label>
            {dates.map((d, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  aria-label={`${i + 1}회차 출발일`}
                  type="date"
                  value={d}
                  onChange={(e) => setDates(dates.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {dates.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="회차 삭제"
                    onClick={() => setDates(dates.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setDates([...dates, ""])}
            >
              <Plus className="h-3.5 w-3.5" /> 출발일 회차 추가
            </Button>
          </div>

          <div className="space-y-2 rounded-lg border border-border/80 bg-secondary/20 p-3.5">
            <Label>승차 정류장 (1번이 대표 집합지)</Label>
            {points.map((p, i) => (
              <div
                key={i}
                className="grid gap-2 rounded-lg border border-border bg-card p-2.5 sm:grid-cols-[1fr_1fr_6.5rem_auto]"
              >
                <Input
                  aria-label={`탑승지 ${i + 1} 장소명`}
                  placeholder="장소명 (예: 잠실역)"
                  value={p.place}
                  onChange={(e) =>
                    setPoints(points.map((x, j) => (j === i ? { ...x, place: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={`탑승지 ${i + 1} 주소`}
                  placeholder="상세 주소"
                  value={p.address}
                  onChange={(e) =>
                    setPoints(
                      points.map((x, j) => (j === i ? { ...x, address: e.target.value } : x)),
                    )
                  }
                />
                <Input
                  aria-label={`탑승지 ${i + 1} 출발 시각`}
                  type="time"
                  value={p.departTime}
                  onChange={(e) =>
                    setPoints(
                      points.map((x, j) => (j === i ? { ...x, departTime: e.target.value } : x)),
                    )
                  }
                />
                {points.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="탑승지 삭제"
                    onClick={() => setPoints(points.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setPoints([...points, emptyPoint()])}
            >
              <Plus className="h-3.5 w-3.5" /> 승차지 추가
            </Button>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={saving}>
          {saving ? "노선 개설 중..." : "신규 투어 노선 등록하기"}
        </Button>

        {created.length > 0 && (
          <div className="rounded-lg border border-primary/20 bg-accent/50 p-4 text-xs sm:text-sm">
            <p className="font-bold text-foreground">
              {created.length}개 회차가 개설되었습니다. 아래 &lsquo;투어 콘텐츠 관리&rsquo;에서
              사진과 코스를 입력해 주세요.
            </p>
            <ul className="mt-2 flex flex-wrap gap-3">
              {created.map((t) => (
                <li key={t.id}>
                  <Link
                    to="/tours/$tourId"
                    params={{ tourId: t.id }}
                    className="font-semibold text-primary underline"
                  >
                    {t.departDate} 상세 확인
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </section>
  );
}
