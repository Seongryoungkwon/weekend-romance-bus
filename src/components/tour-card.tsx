import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { reservedCount, type Tour } from "@/lib/tours";
import { formatDate, isAlmostFull, isLikelyDeparture, seatLabel } from "@/lib/format";
import { SpecialBadges, SpecialPriceLine } from "@/components/special-price";
import { WishlistButton } from "@/components/wishlist-button";

export function TourCard({
  tour,
  concealAlmostFullSeats = false,
}: {
  tour: Tour;
  concealAlmostFullSeats?: boolean;
}) {
  const almostFull = isAlmostFull(tour.remaining_seats, tour.status);
  const soldOut = tour.status !== "open" || tour.remaining_seats === 0;
  const joined = reservedCount(tour);
  const likelyDeparture = isLikelyDeparture(joined, tour.min_departure_count, tour.status);

  return (
    <Link
      to="/tours/$tourId"
      params={{ tourId: tour.id }}
      className="group block overflow-hidden rounded-2xl bg-card shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={tour.cover_image}
          alt={`${tour.title} 대표 사진`}
          loading="lazy"
          width={1200}
          height={800}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium">
          {tour.theme}
        </span>
        {almostFull ? (
          <span className="absolute right-3 top-3 rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-destructive-foreground">
            마감임박
          </span>
        ) : likelyDeparture ? (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            출발유력
          </span>
        ) : null}
        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-foreground/55 text-lg font-semibold text-background">
            예약 마감
          </span>
        )}
        <WishlistButton tourId={tour.id} tourTitle={tour.title} />
      </div>
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <SpecialBadges tour={tour} compact />
        </div>
        <h3 className="text-lg font-semibold leading-snug">{tour.title}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{tour.summary}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDate(tour.depart_date)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            {tour.region}
          </span>
          <span
            className={`inline-flex items-center gap-1 ${almostFull ? "font-semibold text-destructive" : ""}`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {almostFull && concealAlmostFullSeats ? (
              "자리가 얼마 남지 않았어요"
            ) : almostFull ? (
              <span>
                잔여 {""}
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
        <p className="flex flex-wrap items-baseline gap-x-2 pt-1">
          <SpecialPriceLine tour={tour} />
          <span className="text-xs font-normal text-muted-foreground">/ 1인</span>
        </p>

      </div>
    </Link>
  );
}

