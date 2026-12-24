import { describe, it, expect } from "vitest";
import { shareCost, clubOp, csvRows, savings, type ClubRecord, type ClubOp } from "./club";
import { reduceClub, projectClub } from "./club-engine.server";

const month = "2027-01",
  date = "2027-01-23",
  feb = "2027-02";
function room() {
  const people = Array.from({ length: 6 }, (_, i) => ({
    id: crypto.randomUUID() as string,
    name: "친구" + i,
    owner: i === 0,
  }));
  const ids = people.map((p) => p.id),
    owner = ids[0]!,
    member = ids[1]!,
    third = ids[2]!;
  const record: ClubRecord = {
    people,
    invite: crypto.randomUUID(),
    me: owner,
    leader: true,
    waiting: [{ id: crypto.randomUUID(), name: "대기자" }],
    monthly: 30000,
    name: "여섯 친구",
    payload: null,
    revision: 0,
  };
  const actor = (me: string) => ({ ...record, me, leader: me === owner });
  return {
    ids,
    owner,
    member,
    third,
    record,
    view: (me = owner, m = month) => projectClub(actor(me), m),
    doOp: (op: ClubOp, me = owner, m = month) => {
      const { state, settings } = reduceClub(actor(me), m, clubOp.parse(op));
      record.payload = state;
      record.revision++;
      if (settings) Object.assign(record, settings);
    },
  };
}
describe("클럽 월 결산", () => {
  it("회비가 없는 모임과 예비비 0원을 허용한다", () => {
    const { doOp, view } = room();
    doOp({ type: "settings", name: "독서 모임", monthly: 0 });
    expect(view().monthly).toBe(0);
  });
  it("분할 수납, 이월, 목표 준비액을 원 단위로 계산한다", () => {
    const { ids, owner, view, doOp } = room();
    doOp({ type: "bill", amount: 30000, members: ids });
    for (const member of ids)
      doOp({ type: "dues", member, amount: member === owner ? 10000 : 30000, date });
    expect(view().finance).toMatchObject({ dues: 160000, outstanding: 20000 });
    expect(() => doOp({ type: "dues", member: owner, date, amount: 20001 })).toThrow();
    doOp({ type: "dues", member: owner, date, amount: 20000 });
    doOp({ type: "entry", amount: 60000, label: "식비", date, kind: "expense" });
    expect(view(owner, feb).finance.opening).toBe(120000);
    const g = { title: "군산", total: 354000, people: 6, rounds: 2, reserve: 0 };
    doOp({ type: "goal", plan: g });
    expect(savings(view().goal!, 120000)).toEqual({
      ready: 120000,
      shortfall: 234000,
      installment: 19500,
    });
    expect(savings({ ...g, reserve: 60000 }, 180000).ready).toBe(120000);
    expect(savings(g, 180000).installment).toBe(14500);
  });
  it("미납분은 실제 수납 월에만 기록하고 마감한 달을 보존한다", () => {
    const { ids, member, owner, view, doOp } = room();
    doOp({ type: "bill", amount: 30000, members: [member] });
    doOp({ type: "lock", locked: true });
    expect(() => doOp({ type: "bill", amount: 30000, members: [owner] })).toThrow();
    doOp({ type: "bill", amount: 30000, members: ids }, owner, feb);
    const late = {
      type: "dues",
      member,
      amount: 30000,
      billMonth: month,
      date: "2027-02-17",
    } as const;
    doOp(late, owner, feb);
    expect(() => doOp(late, owner, feb)).toThrow();
    expect(view().finance).toMatchObject({ dues: 0, outstanding: 30000 });
    expect(view(member, feb).finance).toMatchObject({
      dues: 30000,
      opening: 0,
      outstanding: 180000,
    });
    doOp({ type: "void", id: view(owner, feb).entries[0]!.id, reason: "명단 오류" }, owner, feb);
    expect(view(owner, feb).finance.outstanding).toBe(210000);
    doOp({ type: "lock", locked: true }, owner, feb);
    expect(() => doOp({ type: "lock", locked: false })).toThrow();
  });
  it("청구 중복과 임의의 회원, 날짜, 금액을 거부하고 원본 거래를 보존한다", () => {
    const { member, ids, view, doOp } = room();
    doOp({ type: "bill", amount: 123, members: [member] });
    expect(() => doOp({ type: "bill", amount: 150, members: ids })).toThrow();
    expect(view().bills).toHaveLength(1);
    expect(() => doOp({ type: "bill", amount: 12, members: [crypto.randomUUID()] })).toThrow();
    expect(() => doOp({ type: "dues", member, date: "2027-02-01", amount: 1 })).toThrow();
    for (const amount of [0, -10, 0.3, 100000001])
      expect(clubOp.safeParse({ type: "dues", member, date, amount }).success).toBe(false);
    doOp({ type: "dues", member, amount: 123, date });
    expect(() => doOp({ type: "waive", id: view().bills[0]!.id, reason: "수납됨" })).toThrow();
    doOp({ type: "void", id: view().entries[0]!.id, reason: "오류" });
    doOp({ type: "waive", id: view().bills[0]!.id, reason: "면제" });
    expect(view().entries[0]?.voided).toBe("오류");
    expect(view().waived).toHaveLength(1);
  });
  it("개인 정산을 공금에 합산하지 않고 취소 사유를 남긴다", () => {
    const { owner, member, third, ids, doOp, view } = room();
    for (const n of [1, 5, 775, 99991])
      expect(shareCost(n, ids, owner).reduce((t, p) => t + p.amount, 0)).toBe(n);
    doOp({ type: "split", amount: 10001, members: [owner, member], payer: owner, label: "간식" });
    const split = view().splits[0]!;
    expect(split.parts.map((p) => p.amount)).toEqual([5001, 5000]);
    expect(view(third).splits).toHaveLength(0);
    expect(view(member).splits[0]!.parts).toHaveLength(1);
    expect(view().finance.expense).toBe(0);
    const settle = { type: "settle", member, id: split.id } as const;
    doOp(settle);
    expect(() => doOp({ type: "cancelSplit", id: split.id, reason: "정정" })).toThrow();
    doOp(settle);
    doOp({ type: "cancelSplit", id: split.id, reason: "정정" });
    expect(view(member).splits).toHaveLength(0);
    expect(() => doOp(settle)).toThrow();
  });
  it("CSV에서 이름과 메모가 수식으로 실행되지 않게 처리한다", () => {
    expect(csvRows([["=3+4", 'a"b', "  @bad", 42]])).toBe('\ufeff"\'=3+4","a""b","\'  @bad","42"');
  });
});
describe("클럽 권한과 참여", () => {
  it("운영진도 다른 회원의 회비 상세, 가입 대기, 초대키와 지출 메모에 접근하지 못한다", () => {
    const { doOp, view, member, owner, ids } = room();
    doOp({ type: "staff", id: member });
    doOp({ type: "bill", members: ids, amount: 100 });
    doOp({ type: "dues", member: owner, amount: 55, date });
    doOp({ type: "entry", kind: "expense", label: "비공개", date, amount: 11 });
    const staff = view(member);
    expect(staff.manager).toBe(true);
    expect(staff.leader).toBe(false);
    expect(staff.bills.map((b) => b.member)).toEqual([member]);
    expect(staff.entries).toHaveLength(0);
    expect(staff.finance.dues).toBe(55);
    expect(staff.waiting).toHaveLength(0);
    expect(staff.invite).toBeNull();
    expect(JSON.stringify(staff)).not.toContain("비공개");
    expect(() => doOp({ type: "settings", name: "가로채기", monthly: 100 }, member)).toThrow();
    expect(() =>
      doOp({ type: "entry", kind: "income", label: "허용 안 됨", date, amount: 10 }, member),
    ).toThrow();
    doOp({ type: "pause", id: member });
    expect(() => view(member)).toThrow();
    expect(() => doOp({ type: "post", body: "중지", notice: false }, member)).toThrow();
    doOp({ type: "pause", id: member });
    expect(view(member).manager).toBe(false);
  });
  it("매주 일정을 만들고 참석 답변과 실제 출석을 구분한다", () => {
    const { doOp, view, member, third } = room();
    doOp({ type: "staff", id: member });
    doOp({ type: "event", date, time: "10:00", title: "산책", place: "부평", weeks: 4 }, member);
    expect(view().events).toHaveLength(2);
    expect(view(member, feb).events).toHaveLength(2);
    const id = view().events[0]!.id;
    doOp({ type: "rsvp", id, value: "참석" }, third);
    expect(view().events[0]?.present).toEqual([]);
    expect(() => doOp({ type: "check", id, member: third }, third)).toThrow();
    doOp({ type: "check", id, member: third }, member);
    expect(view().events[0]?.present).toEqual([third]);
    doOp({ type: "cancel", id });
    expect(() => doOp({ type: "rsvp", id, value: "미정" }, third)).toThrow();
  });
  it("투표는 재선택해도 한 표이며 다른 사람의 선택과 공지 확인 여부를 회원에게 숨긴다", () => {
    const { doOp, view, member, third } = room();
    doOp({ type: "poll", title: "날짜", options: ["토", "일"] });
    const id = view().polls[0]!.id;
    doOp({ type: "vote", index: 1, id }, member);
    doOp({ type: "vote", index: 0, id }, member);
    doOp({ type: "close", id });
    expect(view(third).polls[0]?.counts).toEqual([1, 0]);
    expect(view(third).polls[0]).not.toHaveProperty("votes");
    expect(() => doOp({ type: "vote", index: 1, id }, member)).toThrow();
    doOp({ type: "post", body: "공지", notice: true });
    const post = view().posts[0]!.id;
    doOp({ type: "read", id: post }, member);
    expect(view().posts[0]!.read.length).toBe(2);
    expect(view(third).posts[0]?.read).toEqual([]);
    expect(() => doOp({ type: "removePost", id: post }, member)).toThrow();
    doOp({ type: "removePost", id: post });
    expect(view().posts).toEqual([]);
  });
});
