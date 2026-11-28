import { koreaToday } from "@/lib/reviews";

/**
 * 예약은 출발 전날 23:59(한국시간)까지만 받습니다.
 * 한국 날짜 기준 오늘 >= 출발일이면 예약 마감입니다. (DB create_reservation 과 같은 규칙)
 */
export function isBookingClosed(departDate: string, now = new Date()): boolean {
  return koreaToday(now) >= departDate;
}

export const BOOKING_CLOSED_MESSAGE = "예약이 마감된 투어예요. 출발 전날까지 예약할 수 있어요.";
