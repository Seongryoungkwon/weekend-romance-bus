import { describe, expect, it } from "vitest";
import { reservationDemographicsSchema } from "./reservation-demographics";

describe("예약 나이대·성별 필수 검증", () => {
  it("나이대와 성별을 모두 선택하면 통과한다", () => {
    expect(reservationDemographicsSchema.parse({ ageGroup: "30s", gender: "female" })).toEqual({
      ageGroup: "30s",
      gender: "female",
    });
  });

  it("성별은 명시적으로 응답안함을 선택할 수 있다", () => {
    expect(reservationDemographicsSchema.parse({ ageGroup: "60s+", gender: "na" }).gender).toBe("na");
  });

  it("나이대가 비어 있으면 거부한다", () => {
    expect(reservationDemographicsSchema.safeParse({ ageGroup: "", gender: "male" }).success).toBe(false);
  });

  it("성별이 비어 있으면 거부한다", () => {
    expect(reservationDemographicsSchema.safeParse({ ageGroup: "40s", gender: "" }).success).toBe(false);
  });
});
