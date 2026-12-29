import { it, expect } from "vitest";
import { monthGrid, recommend, exploreOp } from "./club-explore";

it("places leap day and the first Sunday correctly", () => {
  expect(monthGrid("2024-02")).toHaveLength(33);
  expect(monthGrid("2024-02")[4]).toBe(1);
  expect(monthGrid("2024-02").at(-1)).toBe(29);
  expect(monthGrid("2026-02")[0]).toBe(1);
});
it("only recommends future bookable tours within total budget and seats", () => {
  const trip = { status: "open", remaining_seats: 4, price: 100, depart_date: "2027-01-01" };
  const later = { ...trip, depart_date: "2027-01-03" };
  expect(
    recommend(
      [
        later,
        { ...trip, price: 101 },
        { ...trip, remaining_seats: 3 },
        { ...trip, group_managed: true },
        { ...trip, status: "closed" },
        { ...trip, depart_date: "2026-12-31" },
        trip,
      ],
      "2026-12-31",
      4,
      400,
    ),
  ).toEqual([trip, later]);
  expect(recommend([trip], "2026-01-01", 0, 100)).toEqual([]);
});
it("rejects invalid album urls, blank nicknames and strips approval fields", () => {
  const groupId = crypto.randomUUID();
  expect(
    exploreOp.safeParse({ groupId, type: "upload", caption: "", image: "https://example.com" })
      .success,
  ).toBe(false);
  expect(exploreOp.safeParse({ groupId, type: "apply", nickname: " " }).success).toBe(false);
  expect(exploreOp.parse({ groupId, type: "apply", nickname: " 회원 ", approved: true })).toEqual({
    groupId,
    type: "apply",
    nickname: "회원",
  });
});
