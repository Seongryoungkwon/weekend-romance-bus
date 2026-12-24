import { describe, it, expect } from "vitest";
import {
  surveyMessage,
  adminInput,
  memberInput,
  forecast,
  funding,
  splitExpense,
  tally,
} from "./group-travel";

const budget = {
  price: 59000,
  bus: 850000,
  marketing: 60000,
  overhead: 200000,
  preparation: 150000,
  per_seat: 8500,
  fee_bps: 300,
};
const row = (a: number, b: number, both_days: number) => ({
  a,
  b,
  both_days,
  channel: "밴드" as const,
});
const round = { groupId: crypto.randomUUID(), campaignId: crypto.randomUUID() };
describe("모임 수요와 여행비", () => {
  it("공개 조사 문안에 해당 회차 링크와 예상비용만 넣고 모임 초대키를 노출하지 않는다", () => {
    const c = {
      id: round.campaignId,
      title: "군산 새해",
      first_day: "2027-01-23",
      second_day: "2027-01-30",
      price: 59000,
      invite: crypto.randomUUID(),
    };
    const message = surveyMessage(c, "https://example.test");
    expect(message).toContain("https://example.test/groups?survey=" + c.id);
    expect(message).toContain("59,000원");
    expect(message).toContain("점심 별도");
    expect(message).not.toContain(c.invite);
    expect(message).not.toContain("invite=");
  });
  it("양일 가능 인원을 각각의 후보일에 더하고 총합에는 한 번만 넣는다", () => {
    expect(tally([row(3, 2, 2), row(3, 2, 2), row(3, 2, 1), row(3, 2, 2)])).toMatchObject({
      unique: 27,
      first: 19,
      second: 15,
      preferred: "first",
    });
  });
  it("날짜별로 4팀·18명 기준을 적용하고 동률이면 앞 날짜를 택한다", () => {
    expect(tally([row(24, 0, 0)]).preferred).toBeNull();
    expect(tally([row(0, 2, 5), row(0, 0, 5), row(0, 0, 5), row(0, 0, 5)]).preferred).toBe(
      "second",
    );
    expect(tally(Array(4).fill(row(0, 0, 5))).preferred).toBe("first");
  });
  it("분담금과 공동경비에서 원 단위 차액을 남기지 않는다", () => {
    expect(funding(6, 59000, 180000, 2)).toEqual({
      target: 354000,
      missing: 174000,
      each: 14500,
      extra: 0,
    });
    expect(funding(6, 59000, 400000, 2).each).toBe(0);
    expect(splitExpense(30002, 5)).toEqual({ each: 6000, extra: 2 });
  });
  it.each([
    [24, 59520, -90480],
    [26, 156980, 6980],
    [27, 205710, 55710],
  ])("%i명 수익에서 준비비를 별도로 차감한다", (n, balance, afterSetup) => {
    expect(forecast(budget, n)).toMatchObject({ balance, afterSetup });
  });
  it("차량비와 광고비를 독립적으로 조정한다", () => {
    expect(forecast({ ...budget, bus: 900000 }, 24).balance).toBe(9520);
    expect(forecast({ ...budget, bus: 900000, marketing: 19520 }, 24).balance).toBe(50000);
  });
  it("모임 요청은 관리자 동작이나 사용자 ID를 받지 않는다", () => {
    expect(memberInput.safeParse({ ...round, action: "approve" }).success).toBe(false);
    expect(
      memberInput.parse({ ...round, action: "vote", pickup: "부평", days: 3, userId: "가짜" }),
    ).not.toHaveProperty("userId");
    expect(memberInput.safeParse({ ...round, action: "hold", seats: 7 }).success).toBe(false);
    expect(memberInput.safeParse({ ...round, action: "post", text: "  " }).success).toBe(false);
    expect(
      memberInput.safeParse({ ...round, action: "fund", prepared: 0, installments: 0 }).success,
    ).toBe(false);
    expect(
      adminInput.safeParse({
        ...round,
        action: "offline",
        a: 4,
        b: 2,
        both: -1,
        code: "G01",
        channel: "밴드",
      }).success,
    ).toBe(false);
  });
});
