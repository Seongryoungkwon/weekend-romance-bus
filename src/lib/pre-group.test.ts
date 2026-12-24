import { describe, expect, it, vi } from "vitest";
import { beforeGroupMigration, operationalInventory } from "./pre-group.server";
import { InventoryNotReady } from "./group-rpc";

type Db = Parameters<typeof operationalInventory>[0];

function client(schemaError: string | null) {
  const legacy = {
    id: "t",
    remaining_seats: 4,
    reservations: [{ headcount: 2 }, { headcount: 3 }],
  };
  const db = {
    rpc: vi.fn().mockResolvedValue({ error: { code: "PGRST202" } }),
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ error: schemaError ? { code: schemaError } : null }),
    in: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockResolvedValue({ data: [legacy], error: null }),
  };
  return { mock: db, db: db as unknown as Db };
}

describe("DB 전환 중 기존 회차 보호", () => {
  it("함수와 테이블이 모두 없을 때만 이전 회차의 결제 인원을 집계한다", async () => {
    const { db, mock } = client("PGRST205");
    const result = await operationalInventory(db, ["t"]);
    expect(result.get("t")).toMatchObject({
      available: 4,
      paid: 5,
      managed: false,
      approved: false,
    });
    expect(mock.eq).toHaveBeenCalledWith("reservations.payment_status", "paid");
    expect(mock.neq).toHaveBeenCalledWith("reservations.status", "cancelled");
  });
  it.each([null, "42501", "PGRST000"])(
    "부분 설치 또는 테이블 조회 오류가 있으면 중단한다 (%s)",
    async (code) => {
      const { db, mock } = client(code);
      await expect(operationalInventory(db, ["t"])).rejects.toBeInstanceOf(InventoryNotReady);
      expect(mock.in).not.toHaveBeenCalled();
    },
  );
  it.each(["P0001", "42501", "REFUND_PENDING", ""])(
    "권한·환불·통신 오류는 이전 처리 경로를 열지 않는다 (%s)",
    async (code) => {
      const { db, mock } = client("PGRST205");
      expect(await beforeGroupMigration(db, { code })).toBe(false);
      expect(mock.from).not.toHaveBeenCalled();
    },
  );
  it("새 함수가 응답하면 별도 조회 없이 승인 상태를 그대로 사용한다", async () => {
    const { db, mock } = client(null);
    mock.rpc.mockResolvedValue({
      error: null,
      data: [{ tour_id: "t", available: 1, paid: 24, managed: true, approved: false }],
    });
    const result = await operationalInventory(db, ["t"]);
    expect(result.get("t")).toMatchObject({ paid: 24, managed: true, approved: false });
    expect(mock.from).not.toHaveBeenCalled();
  });
});
