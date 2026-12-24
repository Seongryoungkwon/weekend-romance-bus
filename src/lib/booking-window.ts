import { koreaToday } from "@/lib/reviews";

/**
 * 예약은 출발 전날 23:59(한국시간)까지만 받습니다.
 * 한국 날짜 기준 오늘 >= 출발일이면 예약 마감입니다. (DB create_reservation 과 같은 규칙)
 */
export function isBookingClosed(departDate: string, now = new Date()): boolean {
  return koreaToday(now) >= departDate;
}

export const BOOKING_CLOSED_MESSAGE = "예약이 마감된 투어예요. 출발 전날까지 예약할 수 있어요.";

/** 투어 찾기 목록에서 숨길 지난 회차 (출발일이 지났거나 종료·취소된 회차) */
export function isPastTour(tour: { status: string; depart_date: string }, today = koreaToday()) {
  return tour.depart_date < today || tour.status === "finished" || tour.status === "cancelled";
}

/** 홈과 검색 목록, 카드 모두 상세 화면과 같은 한국 날짜를 적용합니다. */
export function canBookTour(
  tour: { status: string; remaining_seats: number; depart_date: string },
  today = koreaToday(),
) {
  return tour.status === "open" && tour.remaining_seats > 0 && tour.depart_date > today;
}
