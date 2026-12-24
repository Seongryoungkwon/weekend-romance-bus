import { describe, expect, it } from "vitest";
import { adminPasswordProblem, hasSecondFactor, isAllowedAdmin } from "./admin-access";

const allowed = ["seongryoung@gmail.com"];

describe("isAllowedAdmin", () => {
  it("허용 목록에 있는 확인된 이메일만 관리자다", () => {
    expect(isAllowedAdmin({ email: "seongryoung@gmail.com", emailConfirmed: true }, allowed)).toBe(true);
    expect(isAllowedAdmin({ email: " SeongRyoung@Gmail.com ", emailConfirmed: true }, allowed)).toBe(true);
  });
  it("허용 목록에 없는 계정은 거부한다", () => {
    expect(isAllowedAdmin({ email: "someone@example.com", emailConfirmed: true }, allowed)).toBe(false);
    expect(isAllowedAdmin({ email: "seongryoung@gmail.com.evil.com", emailConfirmed: true }, allowed)).toBe(false);
  });
  it("이메일 확인이 안 된 계정·익명 계정·이메일 없는 계정은 거부한다", () => {
    expect(isAllowedAdmin({ email: "seongryoung@gmail.com", emailConfirmed: false }, allowed)).toBe(false);
    expect(isAllowedAdmin({ email: "seongryoung@gmail.com", emailConfirmed: true, isAnonymous: true }, allowed)).toBe(false);
    expect(isAllowedAdmin({ email: "", emailConfirmed: true }, allowed)).toBe(false);
    expect(isAllowedAdmin({ email: null, emailConfirmed: true }, [""])).toBe(false);
  });
});

describe("hasSecondFactor", () => {
  it("인증 앱 코드까지 확인한 세션만 통과한다", () => {
    expect(hasSecondFactor({ aal: "aal2" })).toBe(true);
    expect(hasSecondFactor({ aal: "aal1" })).toBe(false);
    expect(hasSecondFactor({})).toBe(false);
    expect(hasSecondFactor(null)).toBe(false);
  });
});

describe("adminPasswordProblem", () => {
  it("짧거나 서로 다른 비밀번호를 막는다", () => {
    expect(adminPasswordProblem("short", "short")).toContain("10자");
    expect(adminPasswordProblem("a".repeat(73), "a".repeat(73))).toContain("72자");
    expect(adminPasswordProblem("long-enough-1", "long-enough-2")).toContain("달라요");
    expect(adminPasswordProblem("long-enough-1", "long-enough-1")).toBeNull();
  });
});
