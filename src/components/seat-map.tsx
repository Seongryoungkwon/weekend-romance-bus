import {
  premium28Rows,
  isFrontSeat,
  isRearSeat,
  isSingleSeat,
  seatSurcharge,
  type AssignedSeatLayout,
} from "@/lib/seat-map";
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
  if (extra > 0) return `+${(extra / 1000).toFixed(extra % 1000 === 0 ? 0 : 1)}천`;
  if (extra < 0) return `-${(-extra / 1000).toFixed(-extra % 1000 === 0 ? 0 : 1)}천`;
  return null;
}

/** 우등버스 리무진 시트 모양 좌석 배치도 */
export function SeatMap({
  taken,
  selected,
  front,
  single,
  rear = 0,
  onSeatClick,
  layout = "premium28",
  takenClickable,
  labelFor,
}: Props) {
  const driverSideSingle = layout === "premium28";
  return (
    <div className="mx-auto max-w-sm tabular-nums">
      <div className="rounded-t-3xl rounded-b-xl border-2 border-border bg-secondary/45 px-3 pb-4 pt-4">
        {/* 앞 유리 · 운전석 · 출입문 */}
        <div className="mb-3.5 flex items-center justify-between rounded-lg border border-border/80 bg-card px-3 py-2 text-[11px] font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-muted-foreground/60"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
            </span>
            운전석
          </span>
          <span className="tracking-wider text-foreground/80 uppercase">전면 ↑</span>
          <span className="inline-flex items-center gap-1.5">
            출입구
            <span
              aria-hidden="true"
              className="h-4 w-2 rounded-xs border border-muted-foreground/60"
            />
          </span>
        </div>

        <div className="grid gap-2">
          {premium28Rows(layout).map((row, i) => (
            <div
              key={i}
              className={`grid grid-cols-4 gap-1.5 ${i === 8 ? "mt-1 border-t border-dashed border-border pt-2.5" : ""}`}
            >
              {row.map((seat, j) => {
                if (seat === null) {
                  return (
                    <div
                      key={`a${j}`}
                      aria-hidden="true"
                      className="flex items-center justify-center text-[10px] font-medium text-muted-foreground/55"
                    >
                      {i === 0 ? "통로" : ""}
                    </div>
                  );
                }
                const isTaken = taken.includes(seat);
                const isSel = selected.includes(seat);
                const extra = seatSurcharge(seat, front, single, layout, rear);
                const kind = [
                  isFrontSeat(seat) && "앞좌석",
                  isSingleSeat(seat, layout) && "1인석",
                  isRearSeat(seat) && rear > 0 && "맨 뒷줄 할인",
                ]
                  .filter(Boolean)
                  .join("·");
                const label = labelFor?.(seat);
                const tag = priceTag(extra);
                const tone = isSel
                  ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                  : isTaken
                    ? "border-border/60 bg-muted text-muted-foreground/60"
                    : "border-border bg-card text-foreground group-hover:border-primary/70 group-hover:bg-accent/35";
                return (
                  <button
                    key={seat}
                    type="button"
                    disabled={isTaken && !takenClickable}
                    aria-pressed={isSel}
                    aria-label={`${seat}번 좌석${kind ? ` (${kind})` : ""}${isTaken ? " 예약됨" : ""}${extra > 0 ? ` 추가 ${extra}원` : extra < 0 ? ` 할인 ${-extra}원` : ""}${label ? ` ${label}` : ""}`}
                    onClick={() => onSeatClick(seat)}
                    className={`group flex min-h-13 cursor-pointer flex-col items-center ${
                      isTaken && !takenClickable ? "cursor-not-allowed" : ""
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-3/5 rounded-t border border-b-0 transition ${tone}`}
                    />
                    <span
                      className={`flex w-full flex-1 flex-col items-center justify-center rounded-lg border py-1 text-xs font-bold transition ${tone}`}
                    >
                      <span>{isTaken && !takenClickable ? "마감" : `${seat}번`}</span>
                      {label ? (
                        <span className="max-w-full truncate px-0.5 text-[10px] font-medium opacity-90">
                          {label}
                        </span>
                      ) : tag && !isTaken ? (
                        <span
                          className={`text-[10px] font-medium ${
                            isSel
                              ? "text-primary-foreground/85"
                              : extra < 0
                                ? "text-primary"
                                : "text-muted-foreground"
                          }`}
                        >
                          {tag}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <p className="mt-3 text-center text-[11px] font-medium text-muted-foreground">
          {driverSideSingle
            ? "좌측(운전석) 1인 독립석 · 우측 2인석"
            : "좌측(운전석) 2인석 · 우측 1인 독립석"}
        </p>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[11px] font-medium text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded-xs border border-border bg-card" />
          선택 가능
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded-xs bg-primary" />
          선택 완료
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded-xs border border-border/60 bg-muted" />
          배정 마감
        </span>
      </div>

      {(front > 0 || single > 0 || rear > 0) && (
        <ul className="mt-2 space-y-0.5 rounded-lg bg-secondary/50 px-3 py-2 text-[11px] text-muted-foreground">
          {front > 0 && <li>· 맨 앞줄(1~3번) +{formatPrice(front)}</li>}
          {single > 0 && <li>· 1인 독립석 +{formatPrice(single)}</li>}
          {rear > 0 && (
            <li className="font-medium text-primary">
              · 맨 뒷줄(25~28번) -{formatPrice(rear)} 할인
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
