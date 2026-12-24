import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { DateBlock } from "@/components/date-block";
import { SpecialBadges, SpecialPriceLine } from "@/components/special-price";
import { WishlistButton } from "@/components/wishlist-button";
import { themeColor } from "@/lib/theme-color";
import { getTourStage, TOUR_STAGE_COLOR, TOUR_STAGE_LABEL } from "@/lib/tour-stage";
import { reservedCount, type Tour } from "@/lib/tours";

export function TourCard({ tour }: { tour: Tour }) {
  const stage = getTourStage(tour);
  const color = TOUR_STAGE_COLOR[stage];
  const soldOut = stage === "closed";
  const joined = reservedCount(tour);
  const progress = Math.min(
    100,
    Math.round((joined / Math.max(1, tour.min_departure_count)) * 100),
  );

  return (
    <Link
      to="/tours/$tourId"
      params={{ tourId: tour.id }}
      className="group flex h-full flex-col bg-card"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
        <img
          src={tour.cover_image}
          alt={`${tour.title} 대표 사진`}
          loading="lazy"
          width={1200}
          height={800}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-104"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-foreground">
            <span
              className={`h-2 w-2 rounded-full ${themeColor(tour.theme).dot}`}
              aria-hidden="true"
            />
            {tour.theme}
          </span>
          {!soldOut && (
            <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${color.solid}`}>
              {TOUR_STAGE_LABEL[stage]}
            </span>
          )}
        </div>
        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-navy/70 text-sm font-bold tracking-wide text-navy-foreground backdrop-blur-[1px]">
            예약 마감
          </span>
        )}
        <WishlistButton tourId={tour.id} tourTitle={tour.title} />
      </div>

      <div className="flex flex-1 flex-col justify-between pb-5 pt-3.5">
        <div>
          <div className="flex gap-3">
            <DateBlock tour={tour} />
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-xl font-extrabold leading-snug break-keep text-foreground transition-colors group-hover:text-primary">
                {tour.title}
              </h3>
              <p className="mt-1 flex items-center gap-1 text-sm font-medium text-muted-foreground tabular-nums">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {tour.meeting_time} {tour.meeting_place || tour.region}
                </span>
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 empty:hidden">
            <SpecialBadges tour={tour} compact />
          </div>
        </div>

        <div className={`mt-3 rounded-xl border px-3.5 py-3 tabular-nums ${color.tint}`}>
          <div className="flex items-end justify-between gap-2">
            <p className="text-sm font-semibold">
              {soldOut ? (
                "예약 마감"
              ) : (
                <>
                  <strong className={`text-2xl font-extrabold ${color.text}`}>
                    {tour.remaining_seats}석
                  </strong>{" "}
                  남음
                </>
              )}
            </p>
            <SpecialPriceLine tour={tour} size="lg" />
          </div>
          {tour.paid_seats != null ? (
            <>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-card">
                <div
                  className={`h-full rounded-full ${color.solid}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs font-medium text-muted-foreground">
                결제 {joined}명 · 최소 출발 {tour.min_departure_count}명
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-xs font-medium text-muted-foreground">
              최소 출발 {tour.min_departure_count}명 · 인원 확인 중
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
