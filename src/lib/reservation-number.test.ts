import { describe, expect, it } from "vitest";
import { formatReservationNumber, normalizeReservationNumber } from "@/lib/reservation-number";

describe("normalizeReservationNumber", () => {
  it("하이픈과 공백을 제거하고 대문자로 통일한다", () => {
    expect(normalizeReservationNumber(" nb-k7q2-m9xa ")).toBe("NBK7Q2M9XA");
    expect(normalizeReservationNumber("NB K7Q2 M9XA")).toBe("NBK7Q2M9XA");
  });

  it("예전 형식(NB+날짜+숫자)도 그대로 통과한다", () => {
    expect(normalizeReservationNumber("nb2609125688")).toBe("NB2609125688");
  });
});

describe("formatReservationNumber", () => {
  it("새 형식은 NB-XXXX-XXXX로 표시한다", () => {
    expect(formatReservationNumber("NBK7Q2M9XA")).toBe("NB-K7Q2-M9XA");
    expect(formatReservationNumber("nb-k7q2-m9xa")).toBe("NB-K7Q2-M9XA");
  });

  it("예전 형식은 나누지 않고 그대로 표시한다", () => {
    expect(formatReservationNumber("NB2609125688")).toBe("NB2609125688");
  });
});
