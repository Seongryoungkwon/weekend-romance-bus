import { beforeEach, describe, expect, it, vi } from "vitest";
import { cancelWholeTour } from "./tour-cancel.server";
import { cancelResultMessage } from "./tour-cancel";

type Db = Parameters<typeof cancelWholeTour>[0];
const paid = (n: number) => ({
  id: "r" + n,
  reservation_number: "NB" + n,
  phone: "010",
  total_price: 59000,
  payment_status: "paid",
  payment_method: "toss",
  status: "confirmed",
  payment_key: "key" + n,
});

function setup(
  status = "open",
  approved = true,
  depart_date = "2099-01-30",
  extra: unknown[] = [],
) {
  const log: string[] = [];
  const rows = [
    ...extra,
    paid(1),
    paid(2),
    { ...paid(3), payment_status: "unpaid", payment_key: null },
  ];
  const db = {
    from: (table: string) =>
      table === "tours"
        ? {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { status, min_departure_count: 24, depart_date },
                  error: null,
                }),
              }),
            }),
            update: () => ({
              eq: async () => {
                log.push("close");
                return { error: null };
              },
            }),
          }
        : { select: () => ({ eq: () => ({ neq: async () => ({ data: rows, error: null }) }) }) },
    rpc: async (name: string, args: Record<string, unknown>) => {
      if (name === "travel_inventory")
        return {
          data: [{ tour_id: "t", available: 0, paid: 24, managed: true, approved }],
          error: null,
        };
      log.push(name + ":" + (args["p_id"] ?? args["p_reservation_number"]));
      return { data: true, error: null };
    },
  };
  return { db: db as unknown as Db, log };
}

describe("투어 전체 취소", () => {
  const refund = vi.fn();
  beforeEach(() => {
    refund.mockReset().mockResolvedValue({});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("출발 승인된 회차도 여행사 사정으로 전액 환불하며, 새 예약부터 막는다", async () => {
    const { db, log } = setup();
    const r = await cancelWholeTour(db, refund, "t", "operation");
    expect(r).toEqual({ cancelled: 3, refunded: 118000, toTransfer: 0, failed: [] });
    expect(log[0]).toBe("close");
    expect(refund.mock.calls.map((c) => c[0])).toEqual(["key1", "key2"]);
  });

  it("인원을 채웠거나 승인한 회차는 미달 취소로 처리하지 않는다", async () => {
    const { db, log } = setup();
    await expect(cancelWholeTour(db, refund, "t", "minimum")).rejects.toThrow("미달 취소");
    expect(log).toEqual([]);
    expect(refund).not.toHaveBeenCalled();
  });

  it("환불 한 건이 실패해도 나머지를 처리하고 실패한 예약은 취소로 적지 않는다", async () => {
    const { db, log } = setup();
    refund.mockRejectedValueOnce(new Error("PG"));
    const r = await cancelWholeTour(db, refund, "t", "operation");
    expect(r).toEqual({ cancelled: 2, refunded: 59000, toTransfer: 0, failed: ["NB1"] });
    expect(log).not.toContain("cancel_reservation_with_refund:NB1");
    expect(cancelResultMessage(r)).toContain("NB1");
  });

  it("계좌이체 예약은 토스 환불 없이 취소하고 직접 송금할 금액으로 알린다", async () => {
    const bank = { ...paid(9), payment_method: "bank_transfer", payment_key: "bank_x" };
    const { db, log } = setup("open", true, "2099-01-30", [bank]);
    const r = await cancelWholeTour(db, refund, "t", "operation");
    expect(r).toEqual({ cancelled: 4, refunded: 118000, toTransfer: 59000, failed: [] });
    expect(refund.mock.calls.map((c) => c[0])).not.toContain("bank_x");
    expect(log).toContain("cancel_bank_reservation:NB9");
    expect(cancelResultMessage(r)).toContain("직접 송금 필요 59,000원");
  });

  it("이미 취소한 회차는 남은 환불만 이어서 처리한다", async () => {
    const { db, log } = setup("cancelled", false, "2020-01-01");
    expect((await cancelWholeTour(db, refund, "t", "operation")).cancelled).toBe(3);
    expect(log).not.toContain("close");
  });

  it.each([
    ["finished", "2099-01-30"],
    ["open", "2020-01-01"],
  ])("끝난 회차는 취소하지 않는다 (%s, %s)", async (status, date) => {
    const { db } = setup(status, false, date);
    await expect(cancelWholeTour(db, refund, "t", "operation")).rejects.toThrow("끝난 투어");
    expect(refund).not.toHaveBeenCalled();
  });
});
