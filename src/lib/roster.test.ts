import { describe, expect, it } from "vitest";
import { buildRosterCsv, groupRoster, type RosterRow } from "./roster";

const row = (o: Partial<RosterRow>): RosterRow => ({
  id: "1", reservationNumber: "NBAAAA2222", travelerName: "김철수", travelerPhone: "01012345678",
  customerName: "김철수", customerPhone: "01012345678", headcount: 1, boardingPoint: "잠실역", note: "", checkedIn: false, ...o,
});
const stops = [
  { place: "상봉역", departTime: "07:40", sortOrder: 2 },
  { place: "잠실역", departTime: "07:00", sortOrder: 0 },
];

describe("groupRoster", () => {
  it("승차지 운행 순서대로 묶는다", () => {
    const g = groupRoster([row({ boardingPoint: "상봉역" }), row({ id: "2" })], stops);
    expect(g.map((x) => x.place)).toEqual(["잠실역", "상봉역"]);
  });
  it("탑승 확인 인원을 인원수로 집계한다", () => {
    const g = groupRoster([row({ headcount: 3, checkedIn: true }), row({ id: "2", headcount: 2 })], stops);
    expect(g[0]).toMatchObject({ totalHeadcount: 5, checkedHeadcount: 3 });
  });
});

describe("buildRosterCsv", () => {
  it("BOM과 하이픈 연락처를 넣는다", () => {
    const csv = buildRosterCsv(groupRoster([row({})], stops));
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("010-1234-5678");
  });
  it("수식으로 시작하는 값을 무력화한다", () => {
    const csv = buildRosterCsv(groupRoster([row({ note: "=HYPERLINK(1)" })], stops));
    expect(csv).toContain("'=HYPERLINK(1)");
  });
});
