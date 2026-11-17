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
import { getSeatsForAdmin, moveSeatByAdmin, setSeatLayoutByAdmin, type AdminSeatInfo } from "@/lib/seats.functions";
import { isAssignedSeatLayout, SEAT_LAYOUT_LABEL, type SeatLayout } from "@/lib/seat-map";

export function AdminSeatLayout({ code }: { code: string }) {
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
      setTours(await listFn({ data: { code } }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function load(id: string) {
    setTourId(id);
    setMoving(null);
    if (!id) return setInfo(null);
    try {
      const next = await getFn({ data: { code, tourId: id } });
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
      await setFn({ data: { code, tourId, layout, front: Number(front) || 0, single: Number(single) || 0, rear: isAssignedSeatLayout(layout) ? Number(rear) || 0 : 0, childPrice: childPrice ? Number(childPrice) : null } });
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
      await moveFn({ data: { code, tourId, reservationId: from.reservationId, from: moving, to: seat } });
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
    <section className="mt-8 space-y-4 rounded-2xl bg-card p-5 shadow-soft">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Armchair className="h-5 w-5 text-primary" aria-hidden="true" />
        좌석 배치 · 좌석별 요금
      </h2>
      {!tours ? (
        <Button type="button" variant="outline" className="h-14 w-full" onClick={loadTours}>
          투어 목록 불러오기
        </Button>
      ) : (
        <div>
          <Label htmlFor="seat-tour">회차 선택</Label>
          <select
            id="seat-tour"
            value={tourId}
            onChange={(e) => load(e.target.value)}
            className="mt-1 h-14 w-full rounded-md border border-input bg-background px-3 text-base"
          >
            <option value="">회차를 골라 주세요</option>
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
          <fieldset className="space-y-3">
            <legend className="text-base font-semibold">버스 형태</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(["free", "premium28", "premium28_21"] as SeatLayout[]).map((l) => (
                <Button key={l} type="button" variant={layout === l ? "default" : "outline"} className="h-auto min-h-14 whitespace-normal py-2 text-sm" onClick={() => setLayout(l)}>
                  {SEAT_LAYOUT_LABEL[l]}
                </Button>
              ))}
            </div>
            {isAssignedSeatLayout(layout) && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="sur-front">맨 앞줄 추가요금(원)</Label>
                  <Input id="sur-front" inputMode="numeric" value={front} onChange={(e) => setFront(e.target.value.replace(/[^0-9]/g, ""))} />
                </div>
                <div>
                  <Label htmlFor="sur-single">1인석 추가요금(원)</Label>
                  <Input id="sur-single" inputMode="numeric" value={single} onChange={(e) => setSingle(e.target.value.replace(/[^0-9]/g, ""))} />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="sur-rear">맨 뒷줄(25~28번) 할인금(원)</Label>
                  <Input id="sur-rear" inputMode="numeric" value={rear} onChange={(e) => setRear(e.target.value.replace(/[^0-9]/g, ""))} />
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="child-price">어린이 요금(원, 선택)</Label>
              <Input id="child-price" inputMode="numeric" placeholder={`비우면 어린이 요금 없음 · 성인 ${info.price.toLocaleString("ko-KR")}원`} value={childPrice} onChange={(e) => setChildPrice(e.target.value.replace(/[^0-9]/g, ""))} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              1+2는 왼쪽 운전석 쪽이 1인석, 2+1은 왼쪽 운전석 쪽이 2인석이에요. 우등은 28석으로 맞춰지며, 이미 예약이 있는 회차는 형태를 바꿀 수 없고 추가요금만 바꿀 수 있어요.
            </p>
            <Button type="button" className="h-14 w-full" disabled={busy} onClick={saveLayout}>
              저장하기
            </Button>
          </fieldset>

          {isAssignedSeatLayout(info.layout) && (
            <div className="space-y-2">
              <p className="text-base font-semibold">좌석 현황</p>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {movingOwner
                  ? `${movingOwner.name}님(${moving}번)을 옮길 빈 좌석을 눌러 주세요. 같은 좌석을 다시 누르면 취소돼요.`
                  : "자리를 바꿔 줄 손님의 좌석을 먼저 누르세요. 좌석을 바꿔도 요금은 그대로예요."}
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
