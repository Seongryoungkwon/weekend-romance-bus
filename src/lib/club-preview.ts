import { type ClubRecord, type ClubState } from "./club";

// Browser-only sample. No user, group, or invitation identifiers from the server.
export const exampleMonth = "2027-01";
export function exampleClub(): ClubRecord {
  const people = ["해솔", "민들레", "산들", "초록", "단풍", "윤슬"].map((name, i) => ({
    id: crypto.randomUUID(),
    name,
    owner: i === 0,
  }));
  const member = (i: number) => people[i]!.id;
  const month = exampleMonth;
  const payload: ClubState = {
    staff: [],
    guests: [],
    posts: [],
    polls: [],
    locks: [],
    events: [
      {
        id: crypto.randomUUID(),
        title: "토요일 공원 산책",
        place: "공원 정문",
        date: month + "-09",
        time: "10:00",
        cancelled: false,
        present: people.slice(0, 4).map((p) => p.id),
        answers: Object.fromEntries(people.map((p, i) => [p.id, i < 5 ? "참석" : "불참"])),
      },
    ],
    bills: people.map((p) => ({ id: crypto.randomUUID(), member: p.id, month, amount: 30000 })),
    entries: [
      {
        id: crypto.randomUUID(),
        month,
        date: month + "-09",
        kind: "expense",
        label: "산책 모임 점심",
        amount: 60000,
      },
      ...[4, 3, 2, 1, 0].map((i) => ({
        id: crypto.randomUUID(),
        month,
        date: month + "-0" + (i + 2),
        kind: "dues" as const,
        member: member(i),
        amount: i === 4 ? 10000 : 30000,
        label: "회비",
      })),
      {
        id: crypto.randomUUID(),
        month: "2026-12",
        date: "2026-12-31",
        kind: "income",
        label: "시작 잔액",
        amount: 20000,
      },
    ],
    splits: [
      {
        id: crypto.randomUUID(),
        month,
        label: "산책 후 커피",
        payer: member(0),
        amount: 16000,
        parts: [0, 1, 2, 4].map((i) => ({ member: member(i), amount: 4000, settled: i !== 4 })),
      },
    ],
  };
  return {
    people,
    leader: true,
    me: member(0),
    monthly: 30000,
    invite: null,
    waiting: [],
    revision: 0,
    name: "토요 산책회 (예시)",
    payload,
  };
}

export function exampleRole(record: ClubRecord, leader: boolean): ClubRecord {
  return { ...record, leader, me: record.people[leader ? 0 : 4]!.id };
}
