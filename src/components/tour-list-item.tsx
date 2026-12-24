import { Link } from "@tanstack/react-router";
import { formatPrice, formatShortDate } from "@/lib/format";
import { getTourStage, TOUR_STAGE_COLOR, TOUR_STAGE_LABEL } from "@/lib/tour-stage";
import type { Tour } from "@/lib/tours";

/** 휴대폰 목록 한 줄: 사진, 모집 상태, 날짜, 남은 좌석, 가격 */
export function TourListItem({ tour }: { tour: Tour }) {
  const stage = getTourStage(tour);
  const color = TOUR_STAGE_COLOR[stage];
  return (
    <Link
      to="/tours/$tourId"
      params={{ tourId: tour.id }}
      className="flex gap-3.5 py-4 transition-colors active:bg-secondary"
    >
      <img
        src={tour.cover_image}
        alt=""
        loading="lazy"
        width={224}
        height={224}
        className="h-28 w-28 shrink-0 rounded-2xl object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col tabular-nums">
        <div className="flex items-center gap-2">
          <span className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${color.solid}`}>
            {TOUR_STAGE_LABEL[stage]}
          </span>
          <span className="text-sm font-bold">{formatShortDate(tour.depart_date)}</span>
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-base font-extrabold leading-snug break-keep">
          {tour.title}
        </h3>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {tour.meeting_time} {tour.meeting_place || tour.region}
        </p>
        <div className="mt-auto flex items-baseline justify-between gap-2 pt-1">
          <span className={`text-sm font-bold ${color.text}`}>
            {stage === "closed" ? "예약 마감" : `${tour.remaining_seats}석 남음`}
          </span>
          <span className="text-lg font-extrabold tracking-tight">{formatPrice(tour.price)}</span>
        </div>
      </div>
    </Link>
  );
}
