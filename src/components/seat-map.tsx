import { premium28Rows, isFrontSeat, isRearSeat, isSingleSeat, seatSurcharge, type AssignedSeatLayout } from "@/lib/seat-map";
import { formatPrice } from "@/lib/format";

type Props = {
  taken: number[];
  selected: number[];
  front: number;
  single: number;
  /** 맨 뒷줄(25~28번) 할인금 */
  rear?: number;
  onSeatClick: (seat: number) => void;
  layout?: AssignedSeatLayout;
  /** 관리자 화면: 팔린 좌석도 누를 수 있게 */
  takenClickable?: boolean;
  labelFor?: (seat: number) => string | undefined;
};

function priceTag(extra: number) {
  if (extra > 0) return `+${extra.toLocaleString("ko-KR")}`;
  if (extra < 0) return `-${(-extra).toLocaleString("ko-KR")}`;
  return null;
}

/** 우등버스 리무진 시트 모양 좌석 배치도 */
export function SeatMap({ taken, selected, front, single, rear = 0, onSeatClick, layout = "premium28", takenClickable, labelFor }: Props) {
  const driverSideSingle = layout === "premium28";
  return (
    <div className="mx-auto max-w-sm">
      <div className="rounded-t-[3rem] rounded-b-2xl border-4 border-border bg-secondary/50 px-3 pb-4 pt-5 shadow-inner">
        {/* 앞 유리 · 운전석 · 출입문 */}
        <div className="mb-4 flex items-end justify-between border-b-2 border-dashed border-border px-1 pb-3 text-xs text-muted-foreground">
          <div className="flex flex-col items-center gap-1">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full border-4 border-muted-foreground/50">
              <span className="h-2 w-2 rounded-full bg-muted-foreground/50" />
            </span>
            <span>운전석</span>
          </div>
          <span className="pb-1 font-medium">앞 ↑</span>
          <div className="flex flex-col items-center gap-1">
            <span aria-hidden="true" className="h-9 w-3 rounded-sm border-2 border-muted-foreground/50" />
            <span>출입문</span>
          </div>
        </div>
        <div className="grid gap-2.5">
          {premium28Rows(layout).map((row, i) => (
            <div key={i} className={`grid grid-cols-4 gap-1.5 ${i === 8 ? "mt-1 border-t border-border pt-3" : ""}`}>
              {row.map((seat, j) => {
                if (seat === null) return <div key={`a${j}`} aria-hidden="true" className="flex items-center justify-center text-[0.6rem] text-muted-foreground/60">{i === 0 ? "통로" : ""}</div>;
                const isTaken = taken.includes(seat);
                const isSel = selected.includes(seat);
                const extra = seatSurcharge(seat, front, single, layout, rear);
                const kind = [
                  isFrontSeat(seat) && "앞좌석",
                  isSingleSeat(seat, layout) && "1인석",
                  isRearSeat(seat) && rear > 0 && "맨 뒷줄 할인",
                ].filter(Boolean).join("·");
                const label = labelFor?.(seat);
                const tag = priceTag(extra);
                const tone = isSel
                  ? "border-primary bg-primary text-primary-foreground"
                  : isTaken
                    ? "border-transparent bg-muted text-muted-foreground"
                    : "border-border bg-card text-foreground group-hover:border-primary";
                return (
                  <button
                    key={seat}
                    type="button"
                    disabled={isTaken && !takenClickable}
                    aria-pressed={isSel}
                    aria-label={`${seat}번 좌석${kind ? ` (${kind})` : ""}${isTaken ? " 예약됨" : ""}${extra > 0 ? ` 추가 ${extra}원` : extra < 0 ? ` 할인 ${-extra}원` : ""}${label ? ` ${label}` : ""}`}
                    onClick={() => onSeatClick(seat)}
                    className={`group flex min-h-16 flex-col items-center ${isTaken && !takenClickable ? "cursor-not-allowed" : ""}`}
                  >
                    {/* 헤드레스트 */}
                    <span aria-hidden="true" className={`h-2 w-1/2 rounded-t-md border-2 border-b-0 transition ${tone}`} />
                    {/* 등받이 + 팔걸이 */}
                    <span className="relative flex w-full flex-1">
                      <span aria-hidden="true" className={`absolute -left-0.5 bottom-0 h-2/3 w-1.5 rounded-full border transition ${tone}`} />
                      <span className={`mx-1 flex w-full flex-col items-center justify-center rounded-b-xl rounded-t-lg border-2 py-1 text-base font-semibold transition ${tone}`}>
                        {isTaken && !takenClickable ? "✕" : seat}
                        {label ? (
                          <span className="max-w-full truncate px-0.5 text-[0.6rem] font-normal">{label}</span>
                        ) : tag && !isTaken ? (
                          <span className="text-[0.6rem] font-normal">{tag}</span>
                        ) : null}
                      </span>
                      <span aria-hidden="true" className={`absolute -right-0.5 bottom-0 h-2/3 w-1.5 rounded-full border transition ${tone}`} />
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          {driverSideSingle ? "운전석 쪽 1인석 · 출입문 쪽 2인석" : "운전석 쪽 2인석 · 출입문 쪽 1인석"}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border-2 border-border bg-card" />선택 가능</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-primary" />선택한 좌석</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-muted" />예약된 좌석</span>
      </div>
      {(front > 0 || single > 0 || rear > 0) && (
        <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
          {front > 0 && <li>맨 앞줄(1~3번) 추가요금 +{formatPrice(front)}</li>}
          {single > 0 && <li>1인석 추가요금 +{formatPrice(single)}</li>}
          {rear > 0 && <li className="text-primary">맨 뒷줄(25~28번) 할인 -{formatPrice(rear)}</li>}
        </ul>
      )}
    </div>
  );
}
