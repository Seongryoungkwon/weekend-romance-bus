import { describe, expect, it } from "vitest";
import { buildRosterCsv, groupRoster, partyOf, rosterPartyTotals, ROSTER_CSV_HEADER, type RosterRow } from "./roster";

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

describe("성인·어린이 인원", () => {
  it("예약별 성인·어린이 인원을 나눈다", () => {
    expect(partyOf({ headcount: 3, childCount: 1 })).toEqual({ adults: 2, children: 1 });
    expect(partyOf({ headcount: 2 })).toEqual({ adults: 2, children: 0 });
  });
  it("투어 전체와 승차지별 어린이 합계를 낸다", () => {
    const rows = [row({ headcount: 3, childCount: 2 }), row({ id: "2", headcount: 2, childCount: 1, boardingPoint: "상봉역" }), row({ id: "3", headcount: 1 })];
    expect(rosterPartyTotals(rows)).toEqual({ adults: 3, children: 3 });
    const g = groupRoster(rows, stops);
    expect(g.map((x) => [x.place, x.childHeadcount])).toEqual([["잠실역", 2], ["상봉역", 1]]);
  });
  it("CSV에 성인·어린이 열을 넣는다", () => {
    const csv = buildRosterCsv(groupRoster([row({ headcount: 3, childCount: 1 })], stops));
    const [head, line] = csv.replace("\uFEFF", "").split("\r\n");
    const cols = (head ?? "").split(",");
    expect(cols).toEqual(ROSTER_CSV_HEADER);
    const cells = (line ?? "").split(",");
    expect(cells[cols.indexOf("인원")]).toBe("3");
    expect(cells[cols.indexOf("성인")]).toBe("2");
    expect(cells[cols.indexOf("어린이")]).toBe("1");
  });
});
