import { expect, it } from "vitest";
import { toPayerDetail, type ReservationRow } from "./reservation-detail";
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
