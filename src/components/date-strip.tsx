import { getTourStage, TOUR_STAGE_COLOR } from "@/lib/tour-stage";
import type { Tour } from "@/lib/tours";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 휴대폰용 출발일 고르기: 옆으로 미는 날짜 줄. 밑의 점은 모집 상태 색입니다. */
export function DateStrip({
  tours,
  value,
  onChange,
}: {
  tours: Tour[];
  value: string;
  onChange: (value: string) => void;
}) {
  const byDate = new Map<string, Tour[]>();
  for (const tour of [...tours].sort((a, b) => a.depart_date.localeCompare(b.depart_date))) {
    if (getTourStage(tour) === "closed") continue;
    byDate.set(tour.depart_date, [...(byDate.get(tour.depart_date) ?? []), tour]);
  }
  if (byDate.size === 0) return null;

  const base =
    "flex h-19 w-14 shrink-0 cursor-pointer flex-col items-center justify-center rounded-2xl tabular-nums transition-transform active:scale-95";
  const tone = (active: boolean) =>
    active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground";

  return (
    <div
      className="scrollbar-hide -mx-4 flex gap-2 overflow-x-auto px-4"
      role="group"
      aria-label="출발일"
    >
      <button
        type="button"
        aria-pressed={value === ""}
        onClick={() => onChange("")}
        className={`${base} ${tone(value === "")} text-sm font-bold`}
      >
        전체
      </button>
      {[...byDate].map(([date, dayTours]) => {
        const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
        const active = value === date;
        return (
          <button
            key={date}
            type="button"
            aria-pressed={active}
            aria-label={`${m}월 ${d}일 출발, ${dayTours.length}개`}
            onClick={() => onChange(active ? "" : date)}
            className={`${base} ${tone(active)}`}
          >
            <span className="text-xs font-semibold">
              {WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}
            </span>
            <span className="text-lg font-extrabold leading-tight">
              {m}/{d}
            </span>
            <span className="mt-1 flex gap-1">
              {dayTours.slice(0, 3).map((tour) => (
                <span
                  key={tour.id}
                  className={`h-2 w-2 rounded-full ring-1 ring-card ${TOUR_STAGE_COLOR[getTourStage(tour)].solid}`}
                />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
