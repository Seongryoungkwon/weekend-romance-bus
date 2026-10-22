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

type Point = { place: string; address: string; departTime: string };
const emptyPoint = (): Point => ({ place: "", address: "", departTime: "" });

export function AdminTourCreate({ code }: { code: string }) {
  const create = useServerFn(createToursByAdmin);
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState<string>(THEMES[0]);
  const [region, setRegion] = useState("");
  const [summary, setSummary] = useState("");
  const [price, setPrice] = useState("");
  const [seats, setSeats] = useState("40");
  const [minCount, setMinCount] = useState("10");
  const [dates, setDates] = useState<string[]>([""]);
  const [points, setPoints] = useState<Point[]>([emptyPoint()]);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ id: string; departDate: string }[]>([]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
    const errors = validateNewTour(
      { title, region, price: Number(price), totalSeats: Number(seats), dates, boardingPlaces: points.map((p) => p.place) },
      today,
    );
    if (errors.length) { toast.error(errors[0]); return; }
    setSaving(true);
    try {
      const result = await create({
        data: {
          code: code.trim(), title, theme, region, summary,
          price: Number(price), totalSeats: Number(seats), minDepartureCount: Number(minCount) || 0,
          dates: dates.filter(Boolean), points,
        },
      });
      setCreated(result);
      toast.success(`${result.length}개 회차가 등록됐어요.`);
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
          <div><Label htmlFor="nt-seats">좌석수</Label><Input id="nt-seats" className={field} type="number" inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value)} /></div>
          <div><Label htmlFor="nt-min">최소 출발 인원</Label><Input id="nt-min" className={field} type="number" inputMode="numeric" value={minCount} onChange={(e) => setMinCount(e.target.value)} /></div>
        </div>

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
            <p className="font-medium">{created.length}개 회차가 등록됐어요.</p>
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
