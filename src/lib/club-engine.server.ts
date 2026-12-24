import { shareCost, type ClubRecord, type ClubState, type ClubOp } from "./club";

function check(ok: unknown, error = "총무만 변경할 수 있어요."): asserts ok {
  if (!ok) throw new Error(error);
}
function get<T extends { id: string }>(list: T[], id: string) {
  const item = list.find((x) => x.id === id);
  check(item, "대상이 없어요. 새로고침해 주세요.");
  return item;
}
function snapshot(record: ClubRecord): ClubState {
  check(
    !record.payload?.paused?.includes(record.me),
    "클럽 활동이 중지된 계정입니다. 총무에게 복귀를 요청하세요.",
  );
  return structuredClone(
    record.payload ?? {
      staff: [],
      guests: [],
      events: [],
      posts: [],
      polls: [],
      bills: [],
      entries: [],
      splits: [],
      locks: [],
    },
  );
}
function paid(state: ClubState, month: string, member: string) {
  return state.entries.reduce(
    (acc, e) =>
      acc +
      ((e.billMonth ?? e.month) === month && e.kind === "dues" && !e.voided && e.member === member
        ? e.amount
        : 0),
    0,
  );
}
function locked(s: ClubState, month: string) {
  return s.locks.some((m) => m >= month);
}
function newId() {
  return crypto.randomUUID();
}
function addWeek(d: string, i: number) {
  return new Date(Date.parse(d) + i * 604800000).toISOString().slice(0, 10);
}
function toggle(list: string[], key: string) {
  if (list.includes(key)) list.splice(list.indexOf(key), 1);
  else list.push(key);
}
export function reduceClub(record: ClubRecord, month: string, op: ClubOp) {
  const { leader, me } = record;
  const s = snapshot(record);
  const manage = () => check(leader || s.staff.includes(me), "총무와 운영진만 변경할 수 있어요.");
  const active = (id: string) =>
    check(
      record.people.some((p) => p.id === id && !s.paused?.includes(id)) ||
        s.guests.some((g) => g.id === id && !g.archived),
      "현재 활동 중인 회원을 선택해 주세요.",
    );
  const ledger = () => {
    check(leader);
    check(!locked(s, month), "마감한 장부입니다. 최근 마감부터 해제해 주세요.");
  };
  const validDate = (date: string) =>
    check(date.slice(0, 7) === month, "선택한 달의 날짜를 입력해 주세요.");
  const meeting = (id: string) => {
    const event = get(s.events, id);
    check(!event.cancelled, "취소된 일정입니다.");
    return event;
  };
  const poll = (id: string) => {
    const item = get(s.polls, id);
    check(!item.closed, "이미 마감된 투표입니다.");
    return item;
  };
  let settings: { name: string; monthly: number } | null = null;
  switch (op.type) {
    case "settings":
      check(leader);
      settings = { name: op.name, monthly: op.monthly };
      break;
    case "guest":
      check(leader);
      check(
        ![...record.people, ...s.guests].some((p) => p.name === op.name),
        "이미 있는 별명입니다.",
      );
      s.guests.push({ id: newId(), name: op.name, offline: true, owner: false });
      break;
    case "archive": {
      check(leader);
      const g = get(s.guests, op.id);
      g.archived = !g.archived;
      break;
    }
    case "pause": {
      check(leader);
      check(!get(record.people, op.id).owner, "총무 활동은 중지할 수 없어요.");
      s.paused ??= [];
      toggle(s.paused, op.id);
      s.staff = s.staff.filter((id) => id !== op.id);
      break;
    }
    case "removePost": {
      const post = get(s.posts, op.id);
      check(leader || post.author === me, "내가 작성한 글만 삭제할 수 있어요.");
      s.posts = s.posts.filter((p) => p.id !== op.id);
      break;
    }
    case "goal":
      check(leader);
      if (op.plan) s.goal = op.plan;
      else delete s.goal;
      break;
    case "staff":
      check(leader);
      check(!get(record.people, op.id).owner, "총무 권한은 유지됩니다.");
      active(op.id);
      toggle(s.staff, op.id);
      break;
    case "event":
      manage();
      validDate(op.date);
      for (let i = 0; i < op.weeks; i++) {
        const date = addWeek(op.date, i);
        check(date.startsWith("20"), "지원하는 날짜 범위를 넘었어요.");
        check(
          !s.events.some(
            (e) => e.title === op.title && e.date === date && e.time === op.time && !e.cancelled,
          ),
          "같은 일정이 이미 있어요.",
        );
        s.events.push({
          id: newId(),
          title: op.title,
          place: op.place,
          date,
          time: op.time,
          cancelled: false,
          answers: {},
          present: [],
        });
      }
      break;
    case "cancel":
      manage();
      meeting(op.id).cancelled = true;
      break;
    case "rsvp":
      meeting(op.id).answers[me] = op.value;
      break;
    case "check":
      manage();
      active(op.member);
      toggle(meeting(op.id).present, op.member);
      break;
    case "post":
      if (op.notice) manage();
      s.posts.unshift({
        id: newId(),
        author: me,
        body: op.body,
        notice: op.notice,
        read: [me],
        at: new Date().toISOString(),
      });
      break;
    case "read": {
      const p = get(s.posts, op.id);
      check(p.notice, "공지에서만 가능합니다.");
      if (!p.read.includes(me)) p.read.push(me);
      break;
    }
    case "poll":
      manage();
      s.polls.unshift({
        id: newId(),
        title: op.title,
        options: op.options,
        votes: {},
        closed: false,
      });
      break;
    case "vote": {
      const p = poll(op.id);
      check(op.index < p.options.length, "선택지를 확인해 주세요.");
      p.votes[me] = op.index;
      break;
    }
    case "close":
      manage();
      poll(op.id).closed = true;
      break;
    case "bill":
      ledger();
      for (const member of op.members) {
        active(member);
        check(
          !s.bills.some((b) => b.month === month && b.member === member && !b.waived),
          "이달에 이미 청구한 회원이 있어요.",
        );
        s.bills.push({ id: newId(), member, month, amount: op.amount });
      }
      break;
    case "waive": {
      ledger();
      const b = get(s.bills, op.id);
      check(
        b.month === month && !b.waived && !paid(s, month, b.member),
        "납부 기록이 없는 이달 청구만 취소할 수 있어요.",
      );
      b.waived = op.reason;
      break;
    }
    case "dues": {
      ledger();
      validDate(op.date);
      const target = op.billMonth ?? month;
      check(target <= month, "미래 회비는 청구 월부터 받을 수 있어요.");
      const b = s.bills.find((b) => b.month === target && b.member === op.member && !b.waived);
      check(
        b && b.amount - paid(s, target, op.member) >= op.amount,
        "해당 청구의 남은 금액 이내로 입력해 주세요.",
      );
      s.entries.unshift({
        id: newId(),
        month,
        kind: "dues",
        member: op.member,
        date: op.date,
        billMonth: target,
        label: target === month ? "회비" : target + " 미납분",
        amount: op.amount,
      });
      break;
    }
    case "entry":
      ledger();
      validDate(op.date);
      s.entries.unshift({
        id: newId(),
        month,
        kind: op.kind,
        label: op.label,
        date: op.date,
        amount: op.amount,
      });
      break;
    case "void": {
      ledger();
      const e = get(s.entries, op.id);
      check(!e.voided && e.month === month, "이달의 유효한 거래를 선택해 주세요.");
      e.voided = op.reason;
      break;
    }
    case "lock":
      check(leader);
      check(
        !s.locks.some((m) => m > month) && op.locked !== s.locks.includes(month),
        "가장 최근에 마감한 달에서 변경해 주세요.",
      );
      toggle(s.locks, month);
      break;
    case "split":
      ledger();
      active(op.payer);
      op.members.forEach(active);
      check(
        op.members.some((id) => id !== op.payer),
        "정산받을 회원을 선택해 주세요.",
      );
      s.splits.unshift({
        id: newId(),
        month,
        payer: op.payer,
        label: op.label,
        amount: op.amount,
        parts: shareCost(op.amount, op.members, op.payer),
      });
      break;
    case "cancelSplit": {
      ledger();
      const x = get(s.splits, op.id);
      check(
        x.month === month &&
          !x.cancelled &&
          !x.parts.some((p) => p.member !== x.payer && p.amount > 0 && p.settled),
        "정산 확인을 먼저 취소해 주세요.",
      );
      x.cancelled = op.reason;
      break;
    }
    case "settle": {
      ledger();
      const split = get(s.splits, op.id);
      const part = split.parts.find((p) => p.member === op.member);
      check(
        !split.cancelled &&
          split.month === month &&
          part &&
          part.member !== split.payer &&
          part.amount > 0,
        "정산 대상을 확인해 주세요.",
      );
      part.settled = !part.settled;
      break;
    }
  }
  check(
    new TextEncoder().encode(JSON.stringify(s)).length < 1900000,
    "모임 저장 공간이 부족합니다. 총무에게 알려 주세요.",
  );
  return { state: s, settings };
}

export function projectClub(record: ClubRecord, month: string) {
  const { leader, me, name, monthly, revision } = record;
  const s = snapshot(record);
  const manager = leader || s.staff.includes(me);
  const people = [
    ...record.people.map((p) => ({ ...p, archived: !!s.paused?.includes(p.id) })),
    ...s.guests,
  ];
  // Cash flows use the payment date. Outstanding amounts use the original billing month.
  const credits = new Map<string, number>();
  for (const e of s.entries)
    if (!e.voided && e.kind === "dues" && e.member && e.month <= month) {
      const key = (e.billMonth ?? e.month) + e.member;
      credits.set(key, (credits.get(key) ?? 0) + e.amount);
    }
  const bills = s.bills
    .filter((b) => b.month <= month && !b.waived)
    .map((b) => ({ ...b, paid: credits.get(b.month + b.member) ?? 0 }))
    .filter((b) => b.month === month || b.paid < b.amount);
  const finance = {
    opening: 0,
    income: 0,
    expense: 0,
    dues: 0,
    outstanding: bills.reduce((n, b) => n + b.amount - b.paid, 0),
  };
  for (const e of s.entries) {
    if (e.voided || e.month > month) continue;
    if (e.month < month) finance.opening += e.kind === "expense" ? -e.amount : e.amount;
    else finance[e.kind] += e.amount;
  }
  return {
    leader,
    me,
    name,
    monthly,
    revision,
    people,
    manager,
    staff: s.staff,
    invite: leader ? record.invite : null,
    waiting: leader ? record.waiting : [],
    finance,
    goal: s.goal ?? null,
    bills: bills.filter((b) => leader || b.member === me),
    waived: leader ? s.bills.filter((b) => b.month === month && b.waived) : [],
    entries: s.entries
      .filter((e) => e.month === month && (leader || e.member === me))
      .map((e) => (leader ? e : { ...e, voided: e.voided ? "취소" : undefined })),
    locked: locked(s, month),
    lastLock: s.locks.sort().at(-1) ?? null,
    splits: s.splits
      .filter(
        (x) =>
          x.month === month &&
          (leader || !x.cancelled) &&
          (leader || x.payer === me || x.parts.some((p) => p.member === me)),
      )
      .map((x) =>
        leader || x.payer === me ? x : { ...x, parts: x.parts.filter((p) => p.member === me) },
      ),
    events: s.events
      .filter((e) => e.date.startsWith(month))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    posts: s.posts.map((p) => ({
      ...p,
      read: manager ? p.read : p.read.filter((id) => id === me),
    })),
    polls: s.polls.map(({ votes, ...p }) => ({
      ...p,
      selected: votes[me] ?? -1,
      counts: p.options.map((_, i) => Object.values(votes).filter((v) => v === i).length),
    })),
  };
}
export type ClubView = ReturnType<typeof projectClub>;
