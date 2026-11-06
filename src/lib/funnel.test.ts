import { describe, expect, it } from "vitest";
import { computeFunnel } from "./funnel";

describe("computeFunnel", () => {
  it("단계별 고유 세션과 전환율을 계산한다", () => {
    const ev = [
      ...["a", "b", "c", "d", "a"].map((s) => ({ session_id: s, step: "seat_select_start" })),
      ...["a", "b"].map((s) => ({ session_id: s, step: "seat_select_complete" })),
      { session_id: "a", step: "reservation_submitted" },
    ];
    const r = computeFunnel(ev);
    expect(r.map((x) => x.sessions)).toEqual([4, 2, 1, 0]);
    expect(r[1]?.fromPrev).toBe(50);
    expect(r[2]?.fromStart).toBe(25);
    expect(r[3]?.fromPrev).toBe(0);
  });
  it("시작이 없으면 전환율은 null", () => {
    expect(computeFunnel([])[1]?.fromPrev).toBeNull();
  });
});
