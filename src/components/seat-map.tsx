import { premium28Rows, isFrontSeat, isSingleSeat, seatSurcharge, type AssignedSeatLayout } from "@/lib/seat-map";
import { formatPrice } from "@/lib/format";

type Props = {
  taken: number[];
  selected: number[];
  front: number;
  single: number;
  onSeatClick: (seat: number) => void;
  layout?: AssignedSeatLayout;
  /** 관리자 화면: 팔린 좌석도 누를 수 있게 */
  takenClickable?: boolean;
  labelFor?: (seat: number) => string | undefined;
};

export function SeatMap({ taken, selected, front, single, onSeatClick, layout = "premium28", takenClickable, labelFor }: Props) {
  return (
    <div className="rounded-xl border border-border bg-secondary/40 p-3">
      <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>앞 · 왼쪽 운전석</span>
        <span>오른쪽 출입문 →</span>
      </div>
      <div className="mx-auto grid max-w-xs gap-2">
        {premium28Rows(layout).map((row, i) => (
          <div key={i} className="grid grid-cols-4 gap-2">
            {row.map((seat, j) => {
              if (seat === null) return <div key={`a${j}`} aria-hidden="true" />;
              const isTaken = taken.includes(seat);
              const isSel = selected.includes(seat);
              const extra = seatSurcharge(seat, front, single, layout);
              const kind = [isFrontSeat(seat) && "앞좌석", isSingleSeat(seat, layout) && "1인석"].filter(Boolean).join("·");
              const label = labelFor?.(seat);
              return (
                <button
                  key={seat}
                  type="button"
                  disabled={isTaken && !takenClickable}
                  aria-pressed={isSel}
                  aria-label={`${seat}번 좌석${kind ? ` (${kind})` : ""}${isTaken ? " 예약됨" : ""}${extra ? ` 추가 ${extra}원` : ""}${label ? ` ${label}` : ""}`}
                  onClick={() => onSeatClick(seat)}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-lg border-2 text-base font-semibold transition ${
                    isSel
                      ? "border-primary bg-primary text-primary-foreground"
                      : isTaken
                        ? "border-transparent bg-muted text-muted-foreground"
                        : "border-border bg-card hover:border-primary"
                  } ${isTaken && !takenClickable ? "cursor-not-allowed" : ""}`}
                >
                  {seat}
                  {label ? (
                    <span className="max-w-full truncate px-0.5 text-[0.6rem] font-normal">{label}</span>
                  ) : extra > 0 && !isTaken ? (
                    <span className="text-[0.6rem] font-normal">+{extra.toLocaleString("ko-KR")}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded border-2 border-border bg-card" />선택 가능</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-primary" />선택한 좌석</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-muted" />예약된 좌석</span>
      </div>
      {(front > 0 || single > 0) && (
        <p className="mt-2 text-xs text-muted-foreground">
          {front > 0 && `맨 앞줄 +${formatPrice(front)}`}
          {front > 0 && single > 0 && " · "}
          {single > 0 && `1인석 +${formatPrice(single)}`}
        </p>
      )}
    </div>
  );
}
