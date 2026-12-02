import { expect, it } from "vitest";
import { canSeeOpenChat, toDetail, toPayerDetail, type ReservationRow, type TourRow } from "./reservation-detail";
import { isLegacyReservationNumber } from "./reservation-number";

const row: ReservationRow = {
  reservation_number: "NBK7Q2M9XA",
  customer_name: "김민수",
  phone: "01012345678",
  headcount: 2,
  boarding_point: "잠실역",
  note: "알레르기 있어요",
  total_price: 90000,
  status: "confirmed",
  payment_status: "paid",
  created_at: "2026-11-01T00:00:00Z",
  discount_code: "NBAGAINABC123",
  discount_amount: 10000,
  traveler_name: "박영희",
  traveler_phone: "01099998888",
  tour_id: "t1",
};

it("payment confirmation response hides the booker's personal details", () => {
  const detail = toPayerDetail(row, null);
  expect(detail.customerName).toBe("김*수");
  expect(detail.phone).toBe("");
  expect(detail.note).toBe("");
  expect(detail.discountCode).toBe("");
  expect(detail.travelerName).toBeNull();
  expect(detail.travelerPhone).toBeNull();
  expect(detail.totalPrice).toBe(90000);
  expect(detail.discountAmount).toBe(10000);
});

it("only the old date-based reservation numbers count as guessable", () => {
  expect(isLegacyReservationNumber("NB2609125688")).toBe(true);
  expect(isLegacyReservationNumber("nb-k7q2-m9xa")).toBe(false);
});

const tour: TourRow = {
  id: "t1", title: "가평 투어", theme: "자연", region: "가평", depart_date: "2027-01-10",
  meeting_place: "잠실역", cover_image: "", price: 50000,
};
const chat = "https://open.kakao.com/o/abc";

it("open chat link is included only for paid, non-cancelled reservations", () => {
  expect(toDetail(row, tour, chat).tour?.openChatUrl).toBe(chat);
  expect(toPayerDetail(row, tour, chat).tour?.openChatUrl).toBe(chat);
  expect(toDetail({ ...row, payment_status: "unpaid", status: "pending" }, tour, chat).tour?.openChatUrl).toBe("");
  expect(toDetail({ ...row, status: "cancelled" }, tour, chat).tour?.openChatUrl).toBe("");
  expect(canSeeOpenChat({ status: "cancelled", payment_status: "refunded" })).toBe(false);
});

it("open chat link is never included unless the caller passes it after verification", () => {
  expect(toDetail(row, tour).tour?.openChatUrl).toBe("");
});
