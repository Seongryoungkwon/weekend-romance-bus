import { describe, expect, it } from "vitest";
import { premium28Rows, seatSurcharge, toggleSeat, totalSeatSurcharge } from "./seat-map";

describe("28인승 우등 좌석", () => {
  it("좌석은 정확히 28개", () => {
    expect(premium28Rows().flat().filter((s) => s !== null)).toHaveLength(28);
  });
  it("맨 앞 1인석(1번)은 앞좌석+1인석 추가요금을 모두 받는다", () => {
    expect(seatSurcharge(1, 5000, 3000)).toBe(8000);
  });
  it("맨 앞 2인석(2번)은 앞좌석 요금만", () => {
    expect(seatSurcharge(2, 5000, 3000)).toBe(5000);
  });
  it("중간 1인석(4번)은 1인석 요금만", () => {
    expect(seatSurcharge(4, 5000, 3000)).toBe(3000);
  });
  it("일반석·뒷줄은 추가요금 없음", () => {
    expect(seatSurcharge(5, 5000, 3000)).toBe(0);
    expect(seatSurcharge(25, 5000, 3000)).toBe(0);
  });
  it("여러 좌석 추가요금 합계", () => {
    expect(totalSeatSurcharge([1, 2, 5], 5000, 3000)).toBe(13000);
  });
  it("인원수보다 많이 고를 수 없고, 이미 팔린 좌석은 못 고른다", () => {
    expect(toggleSeat([2], 5, 1, [])).toEqual([2]);
    expect(toggleSeat([], 5, 2, [5])).toEqual([]);
    expect(toggleSeat([2], 2, 2, [])).toEqual([]);
  });
});
