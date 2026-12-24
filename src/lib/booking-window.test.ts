import { describe, expect, it } from "vitest";
import { canBookTour, isBookingClosed, isPastTour } from "./booking-window";
import { friendlyReservationError } from "./reservation-detail";

describe("예약 마감 (출발 전날 23:59 한국시간까지)", () => {
  const depart = "2026-12-05";
  it("출발 전날 23:59(KST)에는 예약할 수 있다", () => {
    expect(isBookingClosed(depart, new Date("2026-12-04T23:59:59+09:00"))).toBe(false);
  });
  it("출발 당일 00:00(KST)부터는 예약할 수 없다", () => {
    expect(isBookingClosed(depart, new Date("2026-12-05T00:00:00+09:00"))).toBe(true);
  });
  it("출발일이 지난 뒤에도 예약할 수 없다", () => {
    expect(isBookingClosed(depart, new Date("2026-12-06T10:00:00+09:00"))).toBe(true);
  });
  it("홈과 검색에서는 전날까지만 잔여석이 있는 모집 중 회차를 센다", () => {
    const tour = { depart_date: depart, status: "open", remaining_seats: 1 };
    expect(canBookTour(tour, "2026-12-04")).toBe(true);
    expect(canBookTour(tour, depart)).toBe(false);
    expect(canBookTour(tour, "2026-12-06")).toBe(false);
    expect(canBookTour({ ...tour, remaining_seats: 0 }, "2026-12-04")).toBe(false);
    expect(canBookTour({ ...tour, status: "closed" }, "2026-12-04")).toBe(false);
  });
  it("투어 찾기에서는 출발일이 지났거나 종료·취소된 회차를 숨긴다", () => {
    expect(isPastTour({ depart_date: depart, status: "open" }, depart)).toBe(false);
    expect(isPastTour({ depart_date: depart, status: "closed" }, "2026-12-04")).toBe(false);
    expect(isPastTour({ depart_date: depart, status: "open" }, "2026-12-06")).toBe(true);
    expect(isPastTour({ depart_date: depart, status: "finished" }, "2026-12-04")).toBe(true);
    expect(isPastTour({ depart_date: depart, status: "cancelled" }, "2026-12-04")).toBe(true);
  });
  it("BOOKING_CLOSED 서버 에러를 안내 문구로 바꾼다", () => {
    expect(friendlyReservationError("BOOKING_CLOSED")).toBe(
      "예약이 마감된 투어예요. 출발 전날까지 예약할 수 있어요.",
    );
  });
});
