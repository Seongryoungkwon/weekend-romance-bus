import { Link } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import type { Tour } from "@/lib/tours";
import { formatShortDate, seatLabel } from "@/lib/format";
import { getTourStage, TOUR_STAGE_LABEL, type TourStage } from "@/lib/tour-stage";

const STAGE_STYLE: Record<TourStage, string> = {
  confirmed: "bg-forest text-forest-foreground",
  recruiting: "bg-secondary text-secondary-foreground",
  almostFull: "bg-destructive text-destructive-foreground",
  closed: "bg-muted text-muted-foreground",
};

export function TourRoundsCard({
  rounds,
  currentTourId,
}: {
  rounds: Tour[];
  currentTourId: string;
}) {
  if (rounds.length === 0) return null;

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-base font-bold sm:text-lg">
          <CalendarDays className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
          회차별 운행 · 잔여석 현황
        </h2>
        <span className="text-xs font-semibold text-muted-foreground tabular-nums">
          {rounds.length}개 회차
        </span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
        최소출발인원을 달성한 회차는 출발확정으로 전환됩니다. 다른 날짜를 눌러 바로 이동할 수
        있습니다.
      </p>
      <ul className="mt-3.5 divide-y divide-border rounded-lg border border-border/80 tabular-nums">
        {rounds.map((round) => {
          const stage = getTourStage(round);
          const isCurrent = round.id === currentTourId;
          const content = (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <span className="text-sm font-bold text-foreground">
                  {formatShortDate(round.depart_date)} {round.meeting_time}
                </span>
                {isCurrent && (
                  <span className="shrink-0 rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                    현재 선택됨
                  </span>
                )}
              </span>
              <span className="flex shrink-0 items-center gap-2.5">
                {stage !== "closed" && (
                  <span
                    className={`text-xs ${
                      stage === "almostFull"
                        ? "font-bold text-destructive"
                        : "text-muted-foreground"
                    }`}
                  >
                    {stage === "almostFull" ? (
                      <>
                        잔여{" "}
                        <span
                          className={round.remaining_seats <= 3 ? "inline-block animate-pulse" : ""}
                        >
                          {round.remaining_seats}
                        </span>
                        석
                      </>
                    ) : (
                      seatLabel(round.remaining_seats, round.status)
                    )}
                  </span>
                )}
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${STAGE_STYLE[stage]}`}
                >
                  {TOUR_STAGE_LABEL[stage]}
                </span>
              </span>
            </>
          );
          return (
            <li key={round.id}>
              {isCurrent ? (
                <div className="flex items-center justify-between gap-2 bg-accent/35 px-3.5 py-2.5">
                  {content}
                </div>
              ) : (
                <Link
                  to="/tours/$tourId"
                  params={{ tourId: round.id }}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35"
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
