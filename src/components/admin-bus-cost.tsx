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
export function AdminBusCost() {
  const [open, setOpen] = useState(true);
  const calc = useServerFn(calcBusRoute);
  const [places, setPlaces] = useState<string[]>(["잠실역", "가평 자라섬"]);
  const [busy, setBusy] = useState(false);
  const [routeMsg, setRouteMsg] = useState<string | null>(null);

  async function runRoute() {
    const list = places.map((p) => p.trim()).filter(Boolean);
    if (list.length < 2) {
      setRouteMsg("출발지와 목적지를 넣어 주세요.");
      return;
    }
    setBusy(true);
    setRouteMsg(null);
    try {
      const r = await calc({ data: { places: list } });
      if (!r.ok) {
        setRouteMsg(r.error);
        return;
      }
      setLegs([{ name: r.legs.map((l) => l.name).join(" → "), km: String(r.oneWayKm) }]);
      setToll(String(r.tollOneWay));
      setRoundTrip(true);
      setRouteMsg(
        `편도 ${r.oneWayKm}km, 대형차 통행료 편도 ${r.tollOneWay.toLocaleString("ko-KR")}원을 반영했어요. (${r.legs.map((l) => l.resolved).join(" → ")})`,
      );
    } catch {
      setRouteMsg("경로 계산 중 문제가 생겼어요.");
    } finally {
      setBusy(false);
    }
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
    <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <button
        type="button"
        className="flex w-full cursor-pointer items-center justify-between text-left"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flex items-center gap-2 text-lg font-bold">
          <Calculator className="h-5 w-5 text-primary" aria-hidden="true" />
          대절 운행 원가 · 손익분기 시뮬레이터
        </span>
        <ChevronDown
          className={`h-4.5 w-4.5 text-muted-foreground transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-4 space-y-4 border-t border-border pt-4 tabular-nums">
          <p className="text-xs leading-relaxed text-muted-foreground">
            승차지·목적지를 입력하면 대형 승합 기준 거리와 고속도로 통행료를 산출하여 좌석당 원가와
            최소 손익분기 인원을 시뮬레이션합니다.
          </p>

          <div className="space-y-2.5 rounded-lg border border-border/80 bg-secondary/30 p-3.5">
            <Label>경로 거리 · 통행료 자동 산출</Label>
            {places.map((p, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  aria-label={
                    i === 0 ? "출발지" : i === places.length - 1 ? "목적지" : `경유지 ${i}`
                  }
                  placeholder={
                    i === 0 ? "출발지" : i === places.length - 1 ? "목적지" : `경유지 ${i}`
                  }
                  value={p}
                  onChange={(e) => setPlaces(places.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {i > 0 && i < places.length - 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="경유지 삭제"
                    onClick={() => setPlaces(places.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={places.length >= 7}
                onClick={() =>
                  setPlaces([...places.slice(0, -1), "", places[places.length - 1] ?? ""])
                }
              >
                <Plus className="h-3.5 w-3.5" /> 경유지 추가
              </Button>
              <Button type="button" size="sm" disabled={busy} onClick={runRoute}>
                {busy ? "계산 중…" : "거리·통행료 자동 반영"}
              </Button>
            </div>
            {routeMsg && (
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {routeMsg}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>편도 구간 거리 (km)</Label>
            {legs.map((l, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  aria-label={`${i + 1}구간 이름`}
                  value={l.name}
                  onChange={(e) =>
                    setLegs(legs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                  }
                />
                <Input
                  aria-label={`${i + 1}구간 거리`}
                  className="w-24"
                  inputMode="decimal"
                  value={l.km}
                  onChange={(e) =>
                    setLegs(legs.map((x, j) => (j === i ? { ...x, km: num(e.target.value) } : x)))
                  }
                />
                {legs.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="구간 삭제"
                    onClick={() => setLegs(legs.filter((_, j) => j !== i))}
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
              onClick={() => setLegs([...legs, { name: `경유 구간 ${legs.length + 1}`, km: "" }])}
            >
              <Plus className="h-3.5 w-3.5" /> 구간 수동 추가
            </Button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-primary"
              checked={roundTrip}
              onChange={(e) => setRoundTrip(e.target.checked)}
            />
            동일 경로 왕복 적용 (주행거리·통행료 2배)
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bc-eff">연비 (km/L)</Label>
              <Input
                id="bc-eff"
                className="mt-1"
                inputMode="decimal"
                value={kmPerLiter}
                onChange={(e) => setKmPerLiter(num(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="bc-diesel">경유 단가 (원/L)</Label>
              <Input
                id="bc-diesel"
                className="mt-1"
                inputMode="numeric"
                value={diesel}
                onChange={(e) => setDiesel(num(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="bc-toll">편도 통행료 (원)</Label>
              <Input
                id="bc-toll"
                className="mt-1"
                inputMode="numeric"
                value={toll}
                onChange={(e) => setToll(num(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="bc-fixed">기사·대절 기본료 (원)</Label>
              <Input
                id="bc-fixed"
                className="mt-1"
                inputMode="numeric"
                value={fixed}
                onChange={(e) => setFixed(num(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="bc-seats">버스 좌석수</Label>
              <Input
                id="bc-seats"
                className="mt-1"
                inputMode="numeric"
                value={seats}
                onChange={(e) => setSeats(num(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="bc-price">1인 판매가 (원)</Label>
              <Input
                id="bc-price"
                className="mt-1"
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(num(e.target.value))}
              />
            </div>
          </div>

          <dl
            className="space-y-1.5 rounded-lg border border-border bg-secondary/45 p-4 text-sm"
            aria-live="polite"
          >
            <Row k="총 주행거리" v={`${r.totalKm.toLocaleString("ko-KR")}km`} />
            <Row k={`예상 유류비 (${r.fuelLiters}L)`} v={formatPrice(r.fuel)} />
            <Row k="왕복/편도 통행료" v={formatPrice(r.toll)} />
            <Row k="기사·대절 고정비" v={formatPrice(Number(fixed) || 0)} />
            <div className="border-t border-border pt-2">
              <Row k="총 예상 운행 원가" v={formatPrice(r.total)} strong />
            </div>
            <Row k="좌석 1석당 원가" v={formatPrice(r.perSeat)} />
            <Row
              k="손익분기 최소 인원"
              v={r.breakEven === null ? "-" : `${r.breakEven}명`}
              strong
              highlight
            />
          </dl>
          <p className="text-[11px] text-muted-foreground">
            * 입장권·식대·가이드 수당을 제외한 순수 차량 운행 원가 추정치입니다.
          </p>
        </div>
      )}
    </section>
  );
}

function Row({
  k,
  v,
  strong,
  highlight,
}: {
  k: string;
  v: string;
  strong?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd
        className={
          highlight
            ? "font-bold text-primary"
            : strong
              ? "font-bold text-foreground"
              : "font-medium"
        }
      >
        {v}
      </dd>
    </div>
  );
}
