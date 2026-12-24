import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTourStage, TOUR_STAGE_COLOR, TOUR_STAGE_LABEL, type TourStage } from "@/lib/tour-stage";
import type { Tour } from "@/lib/tours";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const LEGEND: TourStage[] = ["confirmed", "likely", "recruiting", "almostFull"];

function monthWeeks(month: string) {
  const [y = 1970, m = 1] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array<null>(first).fill(null),
    ...Array.from({ length: last }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/** 출발 일정을 모집 상태 색으로 칠해 보여 주는 월 달력 */
export function DepartureCalendar({ tours, today }: { tours: Tour[]; today: string }) {
  const months = useMemo(
    () => [...new Set(tours.map((tour) => tour.depart_date.slice(0, 7)))].sort(),
    [tours],
  );
  const [index, setIndex] = useState(0);
  const month = months[Math.min(index, months.length - 1)];
  if (!month) return null;
  // 첫 출발 전의 빈 주는 건너뛰어 일정이 바로 보이게 합니다.
  const firstDay = Number(
    tours
      .map((tour) => tour.depart_date)
      .filter((date) => date.startsWith(month))
      .sort()[0]
      ?.slice(8) ?? 1,
  );
  const weeks = monthWeeks(month);
  const cells = weeks.slice(Math.floor(weeks.indexOf(firstDay) / 7) * 7);
  const [year, monthNumber] = month.split("-").map(Number);

  return (
    <section aria-labelledby="departure-calendar-title">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="이전 출발 달"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <h2
            id="departure-calendar-title"
            className="text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl"
          >
            {year}년 {monthNumber}월 출발 일정
          </h2>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={index >= months.length - 1}
            onClick={() => setIndex((i) => Math.min(months.length - 1, i + 1))}
            aria-label="다음 출발 달"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
        <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-sm font-semibold">
          {LEGEND.map((stage) => (
            <li key={stage} className="flex items-center gap-1.5">
              <span
                className={`h-3.5 w-3.5 rounded ${TOUR_STAGE_COLOR[stage].solid}`}
                aria-hidden="true"
              />
              {TOUR_STAGE_LABEL[stage]}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="grid grid-cols-7 bg-secondary text-center text-sm font-bold">
          {WEEKDAYS.map((day, i) => (
            <span
              key={day}
              className={`py-2.5 ${i === 0 ? "text-destructive" : i === 6 ? "text-primary" : ""}`}
            >
              {day}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            const date = day ? `${month}-${String(day).padStart(2, "0")}` : "";
            const dayTours = date ? tours.filter((tour) => tour.depart_date === date) : [];
            const weekday = i % 7;
            return (
              <div
                key={i}
                className="min-h-16 min-w-0 border-t border-r border-border/70 p-1 last:border-r-0 sm:min-h-22 sm:p-1.5 [&:nth-child(7n)]:border-r-0"
              >
                {day && (
                  <span
                    className={`block px-0.5 text-xs font-bold tabular-nums sm:text-sm ${
                      date < today
                        ? "text-muted-foreground/50"
                        : weekday === 0
                          ? "text-destructive"
                          : weekday === 6
                            ? "text-primary"
                            : "text-muted-foreground"
                    }`}
                  >
                    {day}
                  </span>
                )}
                {dayTours.map((tour) => {
                  const stage = getTourStage(tour);
                  return (
                    <Link
                      key={tour.id}
                      to="/tours/$tourId"
                      params={{ tourId: tour.id }}
                      aria-label={`${monthNumber}월 ${day}일 ${tour.title}, ${TOUR_STAGE_LABEL[stage]}, ${tour.remaining_seats}석 남음`}
                      className={`mt-1 block rounded-md px-1 py-1.5 text-center leading-tight transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-2 sm:text-left ${TOUR_STAGE_COLOR[stage].solid}`}
                    >
                      <span className="block truncate text-xs font-extrabold sm:text-sm">
                        {tour.region}
                      </span>
                      <span className="block text-xs font-semibold tabular-nums">
                        {tour.remaining_seats}석
                      </span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
