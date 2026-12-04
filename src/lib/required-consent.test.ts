import { describe, expect, it } from "vitest";
import { requiredConsentSchema } from "./required-consent";

describe("required booking consent", () => {
  it("accepts only an explicit true", () => {
    expect(requiredConsentSchema.parse(true)).toBe(true);
  });
  it("rejects a missing, false or non-boolean consent", () => {
    expect(requiredConsentSchema.safeParse(undefined).success).toBe(false);
    expect(requiredConsentSchema.safeParse(false).success).toBe(false);
    expect(requiredConsentSchema.safeParse("true").success).toBe(false);
    expect(requiredConsentSchema.safeParse(null).success).toBe(false);
  });
});
