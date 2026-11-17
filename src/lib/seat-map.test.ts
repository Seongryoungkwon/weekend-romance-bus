import { describe, expect, it } from "vitest";
import {
  premium28Rows,
  seatCountForLayout,
  seatSurcharge,
  toggleSeat,
  totalSeatSurcharge,
} from "./seat-map";

describe("28인승 우등 좌석", () => {
  it("두 방향 모두 좌석은 정확히 28개", () => {
    expect(premium28Rows().flat().filter((s) => s !== null)).toHaveLength(28);
    expect(premium28Rows("premium28_21").flat().filter((s) => s !== null)).toHaveLength(28);
  });

  it("1+2 배치는 왼쪽 1인석, 2+1 배치는 왼쪽 2인석", () => {
    expect(premium28Rows("premium28")[0]).toEqual([1, null, 2, 3]);
    expect(premium28Rows("premium28_21")[0]).toEqual([1, 2, null, 3]);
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

  it("2+1 배치에서는 오른쪽 3번·6번이 1인석 요금을 받는다", () => {
    expect(seatSurcharge(3, 5000, 3000, "premium28_21")).toBe(8000);
    expect(seatSurcharge(6, 5000, 3000, "premium28_21")).toBe(3000);
    expect(seatSurcharge(1, 5000, 3000, "premium28_21")).toBe(5000);
    expect(seatSurcharge(4, 5000, 3000, "premium28_21")).toBe(0);
  });

  it("일반석·뒷줄은 추가요금 없음", () => {
    expect(seatSurcharge(5, 5000, 3000)).toBe(0);
    expect(seatSurcharge(25, 5000, 3000)).toBe(0);
  });

  it("여러 좌석 추가요금 합계", () => {
    expect(totalSeatSurcharge([1, 2, 5], 5000, 3000)).toBe(13000);
    expect(totalSeatSurcharge([1, 3, 4], 5000, 3000, "premium28_21")).toBe(13000);
  });

  it("지정석 등록은 입력값과 관계없이 28석으로 저장한다", () => {
    expect(seatCountForLayout("premium28", 40)).toBe(28);
    expect(seatCountForLayout("premium28_21", 40)).toBe(28);
    expect(seatCountForLayout("free", 40)).toBe(40);
  });

  it("인원수보다 많이 고를 수 없고, 이미 팔린 좌석은 못 고른다", () => {
    expect(toggleSeat([2], 5, 1, [])).toEqual([2]);
    expect(toggleSeat([], 5, 2, [5])).toEqual([]);
    expect(toggleSeat([2], 2, 2, [])).toEqual([]);
  });
});

describe("맨 뒷줄 할인", () => {
  it("25~28번은 설정한 할인금만큼 빠짐", () => {
    expect(seatSurcharge(28, 5000, 3000, "premium28", 4000)).toBe(-4000);
  });
});
