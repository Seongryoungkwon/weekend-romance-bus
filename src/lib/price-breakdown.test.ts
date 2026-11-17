import { describe, expect, it } from "vitest";
import { priceBreakdown } from "./price-breakdown";
import { busCost } from "./bus-cost";

const base = { price: 50000, childPrice: 40000, layout: "premium28" as const, front: 5000, single: 3000, rear: 4000 };

describe("priceBreakdown", () => {
  it("adds front+single surcharge and subtracts rear discount", () => {
    const r = priceBreakdown({ ...base, adults: 2, children: 0, seats: [1, 26] });
    expect(r.total).toBe(100000 + 8000 - 4000);
  });
  it("charges child price for children", () => {
    const r = priceBreakdown({ ...base, adults: 1, children: 1, seats: [5, 6] });
    expect(r.total).toBe(90000);
  });
});

describe("busCost", () => {
  it("doubles distance and toll for round trip", () => {
    const r = busCost({ legsKm: [10, 90], roundTrip: true, kmPerLiter: 3, dieselPrice: 1500, tollOneWay: 10000, fixedCost: 300000, seats: 28, price: 50000 });
    expect(r.totalKm).toBe(200);
    expect(r.fuel).toBe(100000);
    expect(r.toll).toBe(20000);
    expect(r.total).toBe(420000);
    expect(r.breakEven).toBe(9);
  });
});
