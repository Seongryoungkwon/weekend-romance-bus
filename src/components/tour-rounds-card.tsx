import { Link } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { reservedCount, type Tour } from "@/lib/tours";
import { formatShortDate, isAlmostFull, isLikelyDeparture } from "@/lib/format";

type RoundStage = "confirmed" | "recruiting" | "almostFull" | "closed";

function roundStage(tour: Tour): RoundStage {
  if (tour.status !== "open" || tour.remaining_seats === 0) return "closed";
  if (isAlmostFull(tour.remaining_seats, tour.status)) return "almostFull";
  const joined = reservedCount(tour);
  if (joined >= tour.min_departure_count) return "confirmed";
  if (isLikelyDeparture(joined, tour.min_departure_count, tour.status)) return "confirmed";
  return "recruiting";
}

const STAGE_STYLE: Record<RoundStage, { label: string; className: string }> = {
  confirmed: { label: "출발확정", className: "bg-accent text-accent-foreground" },
  recruiting: { label: "모집중", className: "bg-secondary text-secondary-foreground" },
  almostFull: { label: "마감임박", className: "bg-destructive text-destructive-foreground" },
  closed: { label: "마감", className: "bg-muted text-muted-foreground" },
};

export function TourRoundsCard({ rounds, currentTourId }: { rounds: Tour[]; currentTourId: string }) {
  if (rounds.length === 0) return null;

  return (
    <section className="rounded-2xl bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-1.5 text-xl font-bold">
        <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
        회차별 출발확정 상태
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        최소출발인원을 채운 회차는 출발이 확정돼요.
      </p>
      <ul className="mt-4 divide-y divide-border">
        {rounds.map((round) => {
          const stage = roundStage(round);
          const style = STAGE_STYLE[stage];
          const isCurrent = round.id === currentTourId;
          const content = (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-semibold">
                  {formatShortDate(round.depart_date)} {round.meeting_time}
                </span>
                {isCurrent && (
                  <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[0.7rem] font-semibold text-primary">
                    보고 있는 회차
                  </span>
                )}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {stage !== "closed" && (
                  <span className={`text-xs ${stage === "almostFull" ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
                    잔여 {round.remaining_seats}석
                  </span>
                )}
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}`}>
                  {style.label}
                </span>
              </span>
            </>
          );
          return (
            <li key={round.id}>
              {isCurrent ? (
                <div className="flex items-center justify-between gap-2 py-3">{content}</div>
              ) : (
                <Link
                  to="/tours/$tourId"
                  params={{ tourId: round.id }}
                  className="flex items-center justify-between gap-2 rounded-lg py-3 transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
