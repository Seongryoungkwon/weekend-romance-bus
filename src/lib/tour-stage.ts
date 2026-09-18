import { isAlmostFull, isLikelyDeparture } from "@/lib/format";
import { reservedCount, type Tour } from "@/lib/tours";

export type TourStage = "confirmed" | "recruiting" | "almostFull" | "closed";

export function getTourStage(tour: Tour): TourStage {
  if (tour.status !== "open" || tour.remaining_seats === 0) return "closed";
  if (isAlmostFull(tour.remaining_seats, tour.status)) return "almostFull";
  const joined = reservedCount(tour);
  if (joined >= tour.min_departure_count) return "confirmed";
  if (isLikelyDeparture(joined, tour.min_departure_count, tour.status)) return "confirmed";
  return "recruiting";
}

export const TOUR_STAGE_LABEL: Record<TourStage, string> = {
  confirmed: "출발확정",
  recruiting: "출발대기",
  almostFull: "마감임박",
  closed: "마감",
};