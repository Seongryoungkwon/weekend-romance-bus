import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import type { Tour } from "@/lib/tours";
import { formatShortDate, seatLabel } from "@/lib/format";
import { getTourStage, TOUR_STAGE_COLOR, TOUR_STAGE_LABEL } from "@/lib/tour-stage";

export function TourRoundsCard({
  rounds,
  currentTourId,
}: {
  rounds: Tour[];
  currentTourId: string;
}) {
  if (rounds.length === 0) return null;

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-extrabold sm:text-xl">출발일 선택</h2>
        <span className="text-sm font-semibold text-muted-foreground tabular-nums">
          {rounds.length}개 회차
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        최소출발인원을 달성한 회차는 출발확정으로 전환됩니다. 다른 날짜를 눌러 바로 이동할 수
        있습니다.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2.5 tabular-nums sm:grid-cols-4">
        {rounds.map((round) => {
          const stage = getTourStage(round);
          const color = TOUR_STAGE_COLOR[stage];
          const isCurrent = round.id === currentTourId;
          return (
            <li key={round.id}>
              <Link
                to="/tours/$tourId"
                params={{ tourId: round.id }}
                aria-current={isCurrent ? "true" : undefined}
                className={`relative block h-full rounded-xl border-2 p-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  isCurrent ? "border-primary bg-primary text-primary-foreground" : color.tint
                }`}
              >
                {isCurrent && (
                  <Check className="absolute top-3 right-3 h-5 w-5" aria-label="현재 선택됨" />
                )}
                <span className="block text-lg font-extrabold">
                  {formatShortDate(round.depart_date)}
                </span>
                <span className="block text-sm font-medium">{round.meeting_time} 출발</span>
                <span className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${color.solid}`}>
                    {TOUR_STAGE_LABEL[stage]}
                  </span>
                  {stage !== "closed" && (
                    <span className="text-sm font-bold">
                      {seatLabel(round.remaining_seats, round.status)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
