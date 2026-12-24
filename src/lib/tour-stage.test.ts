import { describe, expect, it, vi } from "vitest";
import { getTourStage, TOUR_STAGE_COLOR } from "./tour-stage";
import { departureConfirmed, toursQuery, type Tour } from "./tours";
import { inventory, InventoryNotReady } from "./group-rpc";

const { rpc, order } = vi.hoisted(() => ({ rpc: vi.fn(), order: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc, from: () => ({ select: () => ({ order }) }) },
}));

const tour = {
  id: "t",
  depart_date: "2099-12-30",
  status: "open",
  total_seats: 27,
  remaining_seats: 7,
  min_departure_count: 24,
  paid_seats: 20,
  group_managed: true,
} as Tour;

describe("모집 상태와 모임 출발 승인", () => {
  it("정원이 남아도 출발일이 지난 경우 마감으로 표시한다", () => {
    expect(getTourStage({ ...tour, depart_date: "2001-01-01" })).toBe("closed");
  });
  it("출발유력 색상은 유지하되 보류석을 결제로 세지 않는다", () => {
    expect(getTourStage(tour)).toBe("likely");
    expect(TOUR_STAGE_COLOR.likely.solid).toBeTruthy();
    expect(getTourStage({ ...tour, paid_seats: 17 })).toBe("recruiting");
  });
  it("모임은 승인까지 출발 확정을 보류하고 일반 회차는 결제 인원으로 판단한다", () => {
    const full = { ...tour, paid_seats: 24, remaining_seats: 3 };
    expect(departureConfirmed(full)).toBe(false);
    expect(departureConfirmed({ ...full, departure_approved: true })).toBe(true);
    expect(departureConfirmed({ ...full, group_managed: false })).toBe(true);
    expect(getTourStage(full)).toBe("almostFull");
    expect(getTourStage({ ...full, remaining_seats: 0 })).toBe("closed");
  });
  it("DB 반영 전 공개 목록은 기존 좌석을 보여주고 승인은 차단한다", async () => {
    const row = { ...tour, paid_seats: undefined, group_managed: undefined, remaining_seats: 2 };
    order.mockResolvedValue({ data: [row], error: null });
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    const load = toursQuery.queryFn;
    if (typeof load !== "function") throw new Error("missing query");
    const result = await load({} as Parameters<typeof load>[0]);
    if (!result[0]) throw new Error("공개 투어가 사라졌어요.");
    expect(result[0].remaining_seats).toBe(2);
    expect(departureConfirmed(result[0])).toBe(false);
    await expect(
      inventory({ rpc } as unknown as Parameters<typeof inventory>[0], ["t"]),
    ).rejects.toBeInstanceOf(InventoryNotReady);
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    await expect(load({} as Parameters<typeof load>[0])).rejects.toThrow("잔여 좌석");
  });
});
