import { describe, expect, it } from "vitest";
import { bookedSeats, validateTourEdit, type TourEditDraft } from "./tour-edit";

const base: TourEditDraft = { title: "가평", price: 50000, totalSeats: 20, departDate: "2026-12-01", minDepartureCount: 10, status: "open" };
const today = "2026-11-04";

describe("validateTourEdit", () => {
  it("예약 좌석보다 적게 줄이면 거부", () => {
    expect(validateTourEdit({ ...base, totalSeats: 7 }, 8, today)[0]).toContain("8석");
  });
  it("예약 좌석과 같게 줄이고 마감 상태면 통과", () => {
    expect(validateTourEdit({ ...base, totalSeats: 8, minDepartureCount: 5, status: "closed" }, 8, today)).toEqual([]);
  });
  it("남은 좌석 0이면 재오픈 불가", () => {
    expect(validateTourEdit({ ...base, totalSeats: 8, minDepartureCount: 5 }, 8, today).length).toBe(1);
  });
  it("과거 출발일 거부", () => {
    expect(validateTourEdit({ ...base, departDate: "2026-11-03" }, 0, today).length).toBe(1);
  });
  it("bookedSeats 계산", () => {
    expect(bookedSeats(20, 12)).toBe(8);
  });
});
