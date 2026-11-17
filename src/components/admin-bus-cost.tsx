import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { calcBusRoute } from "@/lib/route-cost.functions";
import { Calculator, ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { busCost } from "@/lib/bus-cost";
import { formatPrice } from "@/lib/format";

type Leg = { name: string; km: string };
const num = (v: string) => v.replace(/[^0-9.]/g, "");

/** 관리자용 버스 운행 원가 간이 계산기 (예상치) */
export function AdminBusCost({ adminCode }: { adminCode: string }) {
  const [open, setOpen] = useState(false);
  const calc = useServerFn(calcBusRoute);
  const [places, setPlaces] = useState<string[]>(["잠실역", "가평 자라섬"]);
  const [busy, setBusy] = useState(false);
  const [routeMsg, setRouteMsg] = useState<string | null>(null);
  async function runRoute() {
    const list = places.map((p) => p.trim()).filter(Boolean);
    if (list.length < 2) { setRouteMsg("출발지와 목적지를 넣어 주세요."); return; }
    setBusy(true); setRouteMsg(null);
    try {
      const r = await calc({ data: { code: adminCode, places: list } });
      if (!r.ok) { setRouteMsg(r.error); return; }
      setLegs([{ name: r.legs.map((l) => l.name).join(" → "), km: String(r.oneWayKm) }]);
      setToll(String(r.tollOneWay));
      setRoundTrip(true);
      setRouteMsg(`편도 ${r.oneWayKm}km, 대형차 통행료 편도 ${r.tollOneWay.toLocaleString("ko-KR")}원을 반영했어요. (${r.legs.map((l) => l.resolved).join(" → ")})`);
    } catch { setRouteMsg("경로 계산 중 문제가 생겼어요."); } finally { setBusy(false); }
  }
  const [legs, setLegs] = useState<Leg[]>([
    { name: "첫 승차지 → 다음 승차지", km: "10" },
    { name: "마지막 승차지 → 목적지", km: "90" },
  ]);
  const [roundTrip, setRoundTrip] = useState(true);
  const [kmPerLiter, setKmPerLiter] = useState("3");
  const [diesel, setDiesel] = useState("1500");
  const [toll, setToll] = useState("0");
  const [fixed, setFixed] = useState("300000");
  const [seats, setSeats] = useState("28");
  const [price, setPrice] = useState("50000");

  const r = busCost({
    legsKm: legs.map((l) => Number(l.km) || 0),
    roundTrip,
    kmPerLiter: Number(kmPerLiter) || 0,
    dieselPrice: Number(diesel) || 0,
    tollOneWay: Number(toll) || 0,
    fixedCost: Number(fixed) || 0,
    seats: Number(seats) || 0,
    price: Number(price) || 0,
  });

  return (
    <section className="mt-8 rounded-2xl bg-card p-5 shadow-soft">
      <button type="button" className="flex min-h-14 w-full items-center justify-between text-left" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="flex items-center gap-2 text-xl font-bold">
          <Calculator className="h-5 w-5 text-primary" aria-hidden="true" />
          버스 운행 원가 계산기
        </span>
        <ChevronDown className={`h-5 w-5 transition ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            경유하는 승차지를 순서대로 모두 넣어 주세요. 거리·통행료는 지도 앱(대형 승합 기준)에서 확인한 값을 넣으면 예상 원가를 알려드려요.
          </p>
          <div className="space-y-2 rounded-xl border border-border p-4">
            <Label>경로 자동 계산 (대형 버스 기준)</Label>
            {places.map((p, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={i === 0 ? "출발지" : i === places.length - 1 ? "목적지" : `경유지 ${i}`} placeholder={i === 0 ? "출발지" : i === places.length - 1 ? "목적지" : `경유지 ${i}`} className="h-12 text-base" value={p} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? e.target.value : x)))} />
                {i > 0 && i < places.length - 1 && (
                  <Button type="button" variant="ghost" size="icon" className="h-12 w-12" aria-label="경유지 삭제" onClick={() => setPlaces(places.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                )}
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="h-12" disabled={places.length >= 7} onClick={() => setPlaces([...places.slice(0, -1), "", places[places.length - 1] ?? ""])}><Plus className="h-4 w-4" /> 경유지 추가</Button>
              <Button type="button" className="h-12" disabled={busy} onClick={runRoute}>{busy ? "계산 중…" : "거리·통행료 계산해서 반영"}</Button>
            </div>
            {routeMsg && <p className="text-sm text-muted-foreground" aria-live="polite">{routeMsg}</p>}
          </div>
          <div className="space-y-2">
            <Label>편도 구간 거리 (km)</Label>
            {legs.map((l, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`${i + 1}구간 이름`} className="h-12 text-base" value={l.name} onChange={(e) => setLegs(legs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <Input aria-label={`${i + 1}구간 거리`} className="h-12 w-24 text-base" inputMode="decimal" value={l.km} onChange={(e) => setLegs(legs.map((x, j) => (j === i ? { ...x, km: num(e.target.value) } : x)))} />
                {legs.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" className="h-12 w-12" aria-label="구간 삭제" onClick={() => setLegs(legs.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" className="h-12" onClick={() => setLegs([...legs, { name: `경유 구간 ${legs.length + 1}`, km: "" }])}>
              <Plus className="h-4 w-4" /> 경유 구간 추가
            </Button>
          </div>
          <label className="flex min-h-12 items-center gap-2 text-base">
            <input type="checkbox" className="h-5 w-5" checked={roundTrip} onChange={(e) => setRoundTrip(e.target.checked)} />
            같은 길로 왕복 (거리·통행료 2배)
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="bc-eff">연비 (km/L)</Label><Input id="bc-eff" className="h-12 text-base" inputMode="decimal" value={kmPerLiter} onChange={(e) => setKmPerLiter(num(e.target.value))} /></div>
            <div><Label htmlFor="bc-diesel">경유 가격 (원/L)</Label><Input id="bc-diesel" className="h-12 text-base" inputMode="numeric" value={diesel} onChange={(e) => setDiesel(num(e.target.value))} /></div>
            <div><Label htmlFor="bc-toll">편도 통행료 합계 (원)</Label><Input id="bc-toll" className="h-12 text-base" inputMode="numeric" value={toll} onChange={(e) => setToll(num(e.target.value))} /></div>
            <div><Label htmlFor="bc-fixed">기사 일당·대절 기본료 (원)</Label><Input id="bc-fixed" className="h-12 text-base" inputMode="numeric" value={fixed} onChange={(e) => setFixed(num(e.target.value))} /></div>
            <div><Label htmlFor="bc-seats">좌석 수</Label><Input id="bc-seats" className="h-12 text-base" inputMode="numeric" value={seats} onChange={(e) => setSeats(num(e.target.value))} /></div>
            <div><Label htmlFor="bc-price">1인 판매가 (원)</Label><Input id="bc-price" className="h-12 text-base" inputMode="numeric" value={price} onChange={(e) => setPrice(num(e.target.value))} /></div>
          </div>
          <dl className="space-y-1.5 rounded-xl bg-secondary p-4 text-base" aria-live="polite">
            <Row k="총 주행거리" v={`${r.totalKm.toLocaleString("ko-KR")}km`} />
            <Row k={`예상 기름값 (${r.fuelLiters}L)`} v={formatPrice(r.fuel)} />
            <Row k="통행료" v={formatPrice(r.toll)} />
            <Row k="기사·대절 기본료" v={formatPrice(Number(fixed) || 0)} />
            <div className="border-t border-border pt-2"><Row k="예상 운행 원가" v={formatPrice(r.total)} strong /></div>
            <Row k="좌석 1개당 원가" v={formatPrice(r.perSeat)} />
            <Row k="손해 안 보는 최소 인원" v={r.breakEven === null ? "-" : `${r.breakEven}명`} strong />
          </dl>
          <p className="text-xs text-muted-foreground">입장료·식대·가이드비는 포함하지 않은 버스 운행 예상치예요.</p>
        </div>
      )}
    </section>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className={strong ? "font-bold" : "font-medium"}>{v}</dd>
    </div>
  );
}
