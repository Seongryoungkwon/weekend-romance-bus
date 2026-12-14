import { describe, expect, it } from "vitest";
import {
  IDENTITY_ERROR,
  isPaidActiveReservation,
  maskRewardName,
  matchesReservationPhone,
  parseRewardIdentity,
} from "./reward-identity";

describe("reward identity", () => {
  const reservation = { phone: "010-1234-5678", traveler_phone: "010 8765 4321" };
  it("accepts the booker's phone ignoring spaces and hyphens", () => {
    expect(matchesReservationPhone(reservation, "010 1234-5678")).toBe(true);
  });
  it("accepts the traveler's phone ignoring spaces and hyphens", () => {
    expect(matchesReservationPhone(reservation, "010-8765-4321")).toBe(true);
  });
  it("rejects someone else's phone", () => {
    expect(matchesReservationPhone(reservation, "01099999999")).toBe(false);
  });
  it("rejects an absent traveler phone rather than matching empty input", () => {
    expect(matchesReservationPhone({ phone: "01012345678", traveler_phone: null }, "")).toBe(false);
  });
  it("requires both reservation number and phone", () => {
    expect(() => parseRewardIdentity({ phone: "01012345678" })).toThrow(IDENTITY_ERROR);
  });
  it("normalizes a valid pair", () => {
    expect(parseRewardIdentity({ reservationNumber: " nb12345678 ", phone: "010 1234-5678" }))
      .toEqual({ reservationNumber: "NB12345678", phone: "01012345678" });
  });
  it("only a paid, non-cancelled reservation can open rewards", () => {
    expect(isPaidActiveReservation({ status: "confirmed", payment_status: "paid" })).toBe(true);
    expect(isPaidActiveReservation({ status: "pending", payment_status: "unpaid" })).toBe(false);
    expect(isPaidActiveReservation({ status: "cancelled", payment_status: "expired" })).toBe(false);
    expect(isPaidActiveReservation({ status: "cancelled", payment_status: "paid" })).toBe(false);
  });
  it("masks customer names", () => {
    expect(maskRewardName("김민수")).toBe("김*수");
    expect(maskRewardName("김수")).toBe("김*");
    expect(maskRewardName("김")).toBe("*");
  });
});