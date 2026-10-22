import { describe, expect, it } from "vitest";
import { validateNewTour } from "./tour-create";

const base = { title: "가평", region: "가평", price: 59000, totalSeats: 40, dates: ["2026-11-01"], boardingPlaces: ["잠실역"] };
const today = "2026-10-22";

describe("validateNewTour", () => {
  it("정상 입력은 통과", () => expect(validateNewTour(base, today)).toEqual([]));
  it("중복 날짜 거부", () => expect(validateNewTour({ ...base, dates: ["2026-11-01", "2026-11-01"] }, today)).toContain("같은 출발일이 중복됐어요."));
  it("과거 날짜 거부", () => expect(validateNewTour({ ...base, dates: ["2026-10-21"] }, today)).toContain("오늘 이전 날짜는 등록할 수 없어요."));
  it("좌석 101석 거부", () => expect(validateNewTour({ ...base, totalSeats: 101 }, today).length).toBe(1));
  it("좌석 0석 거부", () => expect(validateNewTour({ ...base, totalSeats: 0 }, today).length).toBe(1));
  it("탑승지 없음 거부", () => expect(validateNewTour({ ...base, boardingPlaces: [" "] }, today)).toContain("탑승지를 1곳 이상 입력해 주세요."));
});
