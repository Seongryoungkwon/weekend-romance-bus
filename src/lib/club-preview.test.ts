import { describe, it, expect } from "vitest";
import { exampleClub, exampleMonth, exampleRole } from "./club-preview";
import { reduceClub, projectClub } from "./club-engine";
describe("모임 장부 체험", () => {
  it("총무가 입금한 내역을 회원 본인에게 보여 주고, 새 체험은 독립적으로 시작한다", () => {
    const record = exampleClub();
    const member = exampleRole(record, false);
    const view = projectClub(member, exampleMonth);
    expect(view.entries).toHaveLength(1);
    expect(view.bills).toHaveLength(1);
    expect(view.bills[0]?.paid).toBe(10000);
    const op = {
      type: "dues",
      member: member.me,
      date: exampleMonth + "-10",
      amount: 20000,
    } as const;
    expect(() => reduceClub(member, exampleMonth, op)).toThrow();
    const { state } = reduceClub(record, exampleMonth, op);
    const after = projectClub({ ...member, payload: state }, exampleMonth);
    expect(after.finance).toMatchObject({ dues: 150000, outstanding: 30000 });
    expect(after.bills[0]?.paid).toBe(30000);
    expect(projectClub(exampleClub(), exampleMonth).finance.dues).toBe(130000);
  });
  it("공금 지출은 다음 달로 이월하고 개인 정산은 공금에서 빼지 않는다", () => {
    const record = exampleClub();
    expect(projectClub(record, exampleMonth).finance).toEqual({
      opening: 20000,
      income: 0,
      dues: 130000,
      expense: 60000,
      outstanding: 50000,
    });
    const { state } = reduceClub(record, exampleMonth, {
      type: "entry",
      date: exampleMonth + "-10",
      kind: "expense",
      label: "간식",
      amount: 5000,
    });
    expect(projectClub({ ...record, payload: state }, "2027-02").finance.opening).toBe(85000);
  });
});
