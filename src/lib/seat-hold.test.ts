import { describe, expect, it } from "vitest";
import { isHoldExpired } from "@/lib/seat-hold";

const now = new Date("2026-12-14T12:00:00Z").getTime();
const past = "2026-12-14T11:59:00Z";
const future = "2026-12-14T12:10:00Z";

describe("isHoldExpired", () => {
  it("결제 대기 시간이 지난 미결제 좌석은 비어 있는 것으로 본다", () => {
    expect(isHoldExpired({ status: "pending", payment_status: "unpaid", hold_expires_at: past }, now)).toBe(true);
  });
  it("결제 대기 중인 좌석은 계속 잡혀 있다", () => {
    expect(isHoldExpired({ status: "pending", payment_status: "unpaid", hold_expires_at: future }, now)).toBe(false);
  });
  it("결제 완료된 좌석은 시간이 지나도 잡혀 있다", () => {
    expect(isHoldExpired({ status: "confirmed", payment_status: "paid", hold_expires_at: past }, now)).toBe(false);
    expect(isHoldExpired({ status: "pending", payment_status: "paid", hold_expires_at: past }, now)).toBe(false);
  });
});
