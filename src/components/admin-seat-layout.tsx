import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Armchair } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SeatMap } from "@/components/seat-map";
import { formatShortDate } from "@/lib/format";
import { listToursForEdit, type AdminEditableTour } from "@/lib/admin.functions";
import {
  getSeatsForAdmin,
  moveSeatByAdmin,
  setSeatLayoutByAdmin,
  type AdminSeatInfo,
} from "@/lib/seats.functions";
import { isAssignedSeatLayout, SEAT_LAYOUT_LABEL, type SeatLayout } from "@/lib/seat-map";

const selectClass =
  "mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium shadow-2xs focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

export function AdminSeatLayout() {
  const listFn = useServerFn(listToursForEdit);
  const getFn = useServerFn(getSeatsForAdmin);
  const setFn = useServerFn(setSeatLayoutByAdmin);
  const moveFn = useServerFn(moveSeatByAdmin);
  const [tours, setTours] = useState<AdminEditableTour[] | null>(null);
  const [tourId, setTourId] = useState("");
  const [info, setInfo] = useState<AdminSeatInfo | null>(null);
  const [layout, setLayout] = useState<SeatLayout>("free");
  const [front, setFront] = useState("5000");
  const [single, setSingle] = useState("3000");
  const [rear, setRear] = useState("0");
  const [childPrice, setChildPrice] = useState("");
  const [moving, setMoving] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadTours() {
    try {
      setTours(await listFn({ data: {} }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function load(id: string) {
    setTourId(id);
    setMoving(null);
    if (!id) return setInfo(null);
    try {
      const next = await getFn({ data: { tourId: id } });
      setInfo(next);
      setLayout(next.layout as SeatLayout);
      setRear(String(next.rear));
      setChildPrice(next.childPrice ? String(next.childPrice) : "");
      if (isAssignedSeatLayout(next.layout)) {
        setFront(String(next.front));
        setSingle(String(next.single));
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function saveLayout() {
    setBusy(true);
    try {
      await setFn({
        data: {
          tourId,
          layout,
          front: Number(front) || 0,
          single: Number(single) || 0,
          rear: isAssignedSeatLayout(layout) ? Number(rear) || 0 : 0,
          childPrice: childPrice ? Number(childPrice) : null,
        },
      });
      toast.success("좌석과 요금 설정을 저장했어요.");
      await load(tourId);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onSeat(seat: number) {
    if (!info) return;
    const owner = info.seats.find((s) => s.seat === seat);
    if (moving === null) {
      if (owner) setMoving(seat);
      return;
    }
    if (seat === moving) return setMoving(null);
    if (owner) return toast.error("이미 다른 분이 앉은 좌석이에요. 빈 좌석을 눌러 주세요.");
    const from = info.seats.find((s) => s.seat === moving);
    if (!from) return;
    setBusy(true);
    try {
      await moveFn({ data: { tourId, reservationId: from.reservationId, from: moving, to: seat } });
      toast.success(`${from.name}님 좌석을 ${moving}번 → ${seat}번으로 바꿨어요.`);
      await load(tourId);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const movingOwner = info?.seats.find((s) => s.seat === moving);

  return (
    <section className="mt-6 space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Armchair className="h-5 w-5 text-primary" aria-hidden="true" />
          차량 좌석 배치 · 차등 요금 설정
        </h2>
        {!tours && (
          <Button type="button" variant="outline" size="sm" onClick={loadTours}>
            회차 목록 불러오기
          </Button>
        )}
      </div>

      {tours && (
        <div>
          <Label htmlFor="seat-tour">설정 대상 회차</Label>
          <select
            id="seat-tour"
            value={tourId}
            onChange={(e) => load(e.target.value)}
            className={selectClass}
          >
            <option value="">회차를 선택해 주세요</option>
            {tours.map((t) => (
              <option key={t.id} value={t.id}>
                {formatShortDate(t.departDate)} · {t.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {info && (
        <>
          <fieldset className="space-y-3 rounded-lg border border-border/80 bg-secondary/25 p-4 tabular-nums">
            <legend className="px-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
              좌석 구조 · 가감 요금
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(["free", "premium28", "premium28_21"] as SeatLayout[]).map((l) => (
                <Button
                  key={l}
                  type="button"
                  size="sm"
                  variant={layout === l ? "default" : "outline"}
                  className="h-auto min-h-10 whitespace-normal py-2 text-xs"
                  onClick={() => setLayout(l)}
                >
                  {SEAT_LAYOUT_LABEL[l]}
                </Button>
              ))}
            </div>
            {isAssignedSeatLayout(layout) && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="sur-front">맨 앞줄 추가요금 (원)</Label>
                  <Input
                    id="sur-front"
                    className="mt-1"
                    inputMode="numeric"
                    value={front}
                    onChange={(e) => setFront(e.target.value.replace(/[^0-9]/g, ""))}
                  />
                </div>
                <div>
                  <Label htmlFor="sur-single">1인 독립석 추가요금 (원)</Label>
                  <Input
                    id="sur-single"
                    className="mt-1"
                    inputMode="numeric"
                    value={single}
                    onChange={(e) => setSingle(e.target.value.replace(/[^0-9]/g, ""))}
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="sur-rear">맨 뒷줄(25~28번) 할인금 (원)</Label>
                  <Input
                    id="sur-rear"
                    className="mt-1"
                    inputMode="numeric"
                    value={rear}
                    onChange={(e) => setRear(e.target.value.replace(/[^0-9]/g, ""))}
                  />
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="child-price">어린이 요금 (원, 선택)</Label>
              <Input
                id="child-price"
                className="mt-1"
                inputMode="numeric"
                placeholder={`미입력 시 미운영 · 성인가 ${info.price.toLocaleString("ko-KR")}원`}
                value={childPrice}
                onChange={(e) => setChildPrice(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              우등 리무진은 28석 고정이며, 기존 예약이 존재하는 회차는 배치 구조를 변경할 수
              없습니다.
            </p>
            <Button type="button" className="w-full" disabled={busy} onClick={saveLayout}>
              좌석 · 요금 정책 저장
            </Button>
          </fieldset>

          {isAssignedSeatLayout(info.layout) && (
            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-sm font-bold">배정 좌석 현황 · 자리 이동</p>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {movingOwner
                  ? `${movingOwner.name}님(${moving}번)을 이동할 빈 좌석을 클릭하세요. 같은 좌석을 다시 누르면 취소됩니다.`
                  : "좌석을 변경할 예약자의 좌석을 먼저 클릭한 뒤 빈 좌석을 선택하세요 (결제금액 변동 없음)."}
              </p>
              <SeatMap
                taken={info.seats.map((s) => s.seat)}
                selected={moving ? [moving] : []}
                front={info.front}
                single={info.single}
                rear={info.rear}
                layout={isAssignedSeatLayout(info.layout) ? info.layout : "premium28"}
                takenClickable
                onSeatClick={onSeat}
                labelFor={(seat) => {
                  const o = info.seats.find((s) => s.seat === seat);
                  return o ? `${o.name}${o.paid ? "" : "(대기)"}` : undefined;
                }}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
