import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isPreviewHost,
  isSampleTour,
  samplesEnabled,
  sampleTakenSeats,
  sampleTours,
} from "./sample-tours";
import { getTourStage } from "./tour-stage";

afterEach(() => vi.unstubAllGlobals());

describe("sample tours", () => {
  it("실제 사이트 주소에서는 켜지지 않는다", () => {
    for (const host of [
      "jaemiro.kr",
      "www.jaemiro.kr",
      "weekend-romance-bus.lovable.app",
      "id-preview--x.lovable.app.evil.com",
    ])
      expect(isPreviewHost(host)).toBe(false);
    expect(isPreviewHost("id-preview--d1be0e48-fa63-41c5-a4d9-06f57b47dfa2.lovable.app")).toBe(
      true,
    );
    expect(isPreviewHost("d1be0e48-fa63-41c5-a4d9-06f57b47dfa2.lovableproject.com")).toBe(true);
  });

  it("서버에서는 항상 꺼져 있다", () => {
    vi.stubGlobal("window", undefined);
    expect(samplesEnabled()).toBe(false);
  });

  it("네 가지 모집 상태가 모두 있고 출발일이 앞으로의 주말이다", () => {
    for (const today of ["2026-12-24", "2027-01-02", "2027-02-27"]) {
      const tours = sampleTours(today);
      expect(new Set(tours.map(getTourStage))).toEqual(
        new Set(["confirmed", "likely", "recruiting", "almostFull"]),
      );
      for (const tour of tours) {
        expect(isSampleTour(tour.id)).toBe(true);
        expect(tour.depart_date > today).toBe(true);
        expect([0, 6]).toContain(new Date(`${tour.depart_date}T00:00:00Z`).getUTCDay());
      }
    }
  });

  it("좌석표의 찬 좌석 수가 잔여석과 맞는다", () => {
    for (const tour of sampleTours("2026-12-24")) {
      const seats = new Set(sampleTakenSeats(tour));
      expect(seats.size).toBe(tour.total_seats - tour.remaining_seats);
      for (const seat of seats) expect(seat >= 1 && seat <= 28).toBe(true);
    }
  });
});
