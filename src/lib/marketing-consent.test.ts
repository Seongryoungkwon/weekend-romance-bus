import { describe, expect, it } from "vitest";
import { marketingConsentSchema } from "./marketing-consent";

describe("optional marketing consent", () => {
  it("defaults omitted consent to false", () => {
    expect(marketingConsentSchema.parse(undefined)).toBe(false);
  });
  it("accepts an unchecked consent without blocking reservation validation", () => {
    expect(marketingConsentSchema.parse(false)).toBe(false);
  });
  it("keeps explicit consent true", () => {
    expect(marketingConsentSchema.parse(true)).toBe(true);
  });
  it("rejects non-boolean consent instead of silently opting in", () => {
    expect(marketingConsentSchema.safeParse("false").success).toBe(false);
    expect(marketingConsentSchema.safeParse(null).success).toBe(false);
  });
});