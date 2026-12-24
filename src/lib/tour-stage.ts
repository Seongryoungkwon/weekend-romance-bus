import { canBookTour } from "./booking-window";
import { isAlmostFull, isLikelyDeparture } from "@/lib/format";
import { departureConfirmed, reservedCount, type Tour } from "@/lib/tours";

export type TourStage = "confirmed" | "likely" | "recruiting" | "almostFull" | "closed";

export function getTourStage(tour: Tour): TourStage {
  if (!canBookTour(tour)) return "closed";
  if (isAlmostFull(tour.remaining_seats, tour.status)) return "almostFull";
  const joined = reservedCount(tour);
  if (departureConfirmed(tour)) return "confirmed";
  if (isLikelyDeparture(joined, tour.min_departure_count, tour.status)) return "likely";
  return "recruiting";
}

export const TOUR_STAGE_LABEL: Record<TourStage, string> = {
  confirmed: "출발확정",
  likely: "출발유력",
  recruiting: "모집 중",
  almostFull: "마감임박",
  closed: "마감",
};

/** 모집 상태 색. 달력, 날짜 블록, 배지, 회차 목록이 모두 이 표를 씁니다. */
export const TOUR_STAGE_COLOR: Record<TourStage, { solid: string; tint: string; text: string }> = {
  confirmed: {
    solid: "bg-stage-confirmed text-white",
    tint: "bg-stage-confirmed/12 border-stage-confirmed/45",
    text: "text-stage-confirmed",
  },
  likely: {
    solid: "bg-stage-likely text-white",
    tint: "bg-stage-likely/12 border-stage-likely/45",
    text: "text-stage-likely",
  },
  recruiting: {
    solid: "bg-stage-recruiting text-stage-recruiting-foreground",
    tint: "bg-stage-recruiting/18 border-stage-recruiting/60",
    text: "text-stage-recruiting-foreground",
  },
  almostFull: {
    solid: "bg-destructive text-destructive-foreground",
    tint: "bg-destructive/10 border-destructive/45",
    text: "text-destructive",
  },
  closed: {
    solid: "bg-muted-foreground text-card",
    tint: "bg-muted border-border",
    text: "text-muted-foreground",
  },
};
