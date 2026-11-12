import { describe, expect, it } from "vitest";
import { reviewEligibility, summarizeRatings, REVIEW_ERRORS, koreaToday } from "./reviews";

const paid = { status: "confirmed", payment_status: "paid" };

describe("reviewEligibility", () => {
  it("allows paid reservation after the departure day", () => {
    expect(reviewEligibility(paid, "2026-09-12", "2026-09-13")).toEqual({ ok: true });
  });
  it("blocks on the departure day itself", () => {
    expect(reviewEligibility(paid, "2026-09-12", "2026-09-12")).toEqual({ ok: false, reason: REVIEW_ERRORS.NOT_YET });
  });
  it("blocks unpaid or cancelled reservations", () => {
    expect(reviewEligibility({ status: "pending", payment_status: "unpaid" }, "2026-09-01", "2026-09-13").ok).toBe(false);
    expect(reviewEligibility({ status: "cancelled", payment_status: "paid" }, "2026-09-01", "2026-09-13").ok).toBe(false);
  });
});

describe("summarizeRatings", () => {
  it("rounds average to one decimal", () => {
    expect(summarizeRatings([5, 4, 4])).toEqual({ count: 3, average: 4.3 });
    expect(summarizeRatings([])).toEqual({ count: 0, average: 0 });
  });
});

describe("koreaToday", () => {
  it("uses Korea date after 15:00 UTC", () => {
    expect(koreaToday(new Date("2026-09-12T15:30:00Z"))).toBe("2026-09-13");
  });
});
