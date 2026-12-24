import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { reservedCount, type Tour } from "@/lib/tours";
import { formatDate, isAlmostFull, isLikelyDeparture, seatLabel } from "@/lib/format";
import { SpecialBadges, SpecialPriceLine } from "@/components/special-price";
import { themeColor } from "@/lib/theme-color";
import { WishlistButton } from "@/components/wishlist-button";

export function TourCard({ tour }: { tour: Tour }) {
  const almostFull = isAlmostFull(tour.remaining_seats, tour.status);
  const soldOut = tour.status !== "open" || tour.remaining_seats === 0;
  const joined = reservedCount(tour);
  const isConfirmed = !soldOut && joined >= tour.min_departure_count;
  const likelyDeparture = isLikelyDeparture(joined, tour.min_departure_count, tour.status);
  const progress = Math.min(
    100,
    Math.round((joined / Math.max(1, tour.min_departure_count)) * 100),
  );

  return (
    <Link
      to="/tours/$tourId"
      params={{ tourId: tour.id }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={tour.cover_image}
          alt={`${tour.title} 대표 사진`}
          loading="lazy"
          width={1200}
          height={800}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-104"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold shadow-2xs ${themeColor(tour.theme).solid}`}
          >
            {tour.region} · {tour.theme}
          </span>
          {!soldOut && almostFull ? (
            <span className="rounded-md bg-destructive px-2.5 py-1 text-[11px] font-semibold text-destructive-foreground shadow-2xs">
              마감임박
            </span>
          ) : isConfirmed ? (
            <span className="rounded-md bg-forest px-2.5 py-1 text-[11px] font-semibold text-forest-foreground shadow-2xs">
              출발확정
            </span>
          ) : likelyDeparture ? (
            <span className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-2xs">
              출발유력
            </span>
          ) : null}
        </div>
        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-navy/70 text-sm font-bold tracking-wide text-navy-foreground backdrop-blur-[1px]">
            예약 마감
          </span>
        )}
        <WishlistButton tourId={tour.id} tourTitle={tour.title} />
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1 text-primary font-semibold">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(tour.depart_date)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {tour.meeting_place || tour.region}
            </span>
          </div>

          <h3 className="line-clamp-1 text-base font-bold leading-snug text-foreground group-hover:text-primary transition-colors">
            {tour.title}
          </h3>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {tour.summary}
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <SpecialBadges tour={tour} compact />
          </div>
        </div>

        <div className="mt-4 space-y-3 border-t border-border/80 pt-3">
          {/* 모집 · 잔여좌석 밀도 바 */}
          <div className="space-y-1.5 tabular-nums">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">
                모집 <strong className="font-semibold text-foreground">{joined}</strong>/
                {tour.min_departure_count}명
              </span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  almostFull ? "text-destructive" : "text-foreground/85"
                }`}
              >
                <Users className="h-3 w-3" aria-hidden="true" />
                {almostFull ? (
                  <span>
                    잔여{" "}
                    <span className={tour.remaining_seats <= 3 ? "inline-block animate-pulse" : ""}>
                      {tour.remaining_seats}
                    </span>
                    석
                  </span>
                ) : (
                  seatLabel(tour.remaining_seats, tour.status)
                )}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full transition-all ${
                  soldOut ? "bg-muted-foreground/40" : isConfirmed ? "bg-forest" : "bg-primary"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium text-muted-foreground">1인 기준 요금</span>
            <SpecialPriceLine tour={tour} />
          </div>
        </div>
      </div>
    </Link>
  );
}
