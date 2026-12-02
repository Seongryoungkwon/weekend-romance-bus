import { describe, expect, it } from "vitest";
import { isAllowedAdmin } from "./admin-access";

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
