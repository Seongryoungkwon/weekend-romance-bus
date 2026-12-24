import { z } from "zod";

const id = z.string().uuid();
const members = z
  .array(id)
  .min(1)
  .max(500)
  .refine((ids) => new Set(ids).size === ids.length, "중복된 회원이 있습니다.");
const line = z.string().trim().min(1).max(80);
const name = line.max(36);
const money = z.number().int().min(1).max(100000000);
export const clubMonth = z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/);
const day = z
  .string()
  .date()
  .refine((d) => d.startsWith("20"));
const response = z.enum(["참석", "미정", "불참"]);
export const clubOp = z.discriminatedUnion("type", [
  z.object({ type: z.literal("settings"), name, monthly: z.number().int().min(0).max(10000000) }),
  z.object({ type: z.literal("guest"), name }),
  z.object({ type: z.literal("archive"), id }),
  z.object({ type: z.literal("staff"), id }),
  z.object({ type: z.literal("pause"), id }),
  z.object({ type: z.literal("removePost"), id }),
  z.object({ type: z.literal("cancelSplit"), id, reason: line }),
  z.object({
    type: z.literal("goal"),
    plan: z
      .object({
        title: line,
        total: money,
        people: z.number().int().min(1).max(500),
        rounds: z.number().int().min(1).max(36),
        reserve: z.number().int().min(0).max(100000000),
      })
      .nullable(),
  }),
  z.object({
    type: z.literal("event"),
    title: line,
    date: day,
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    place: line,
    weeks: z.number().int().min(1).max(8),
  }),
  z.object({ type: z.literal("cancel"), id }),
  z.object({ type: z.literal("rsvp"), id, value: response }),
  z.object({ type: z.literal("check"), id, member: id }),
  z.object({
    type: z.literal("post"),
    body: z.string().trim().min(1).max(1200),
    notice: z.boolean(),
  }),
  z.object({ type: z.literal("read"), id }),
  z.object({
    type: z.literal("poll"),
    title: line,
    options: z
      .array(line.max(50))
      .min(2)
      .max(6)
      .refine((v) => new Set(v).size === v.length),
  }),
  z.object({ type: z.literal("vote"), id, index: z.number().int().min(0).max(5) }),
  z.object({ type: z.literal("close"), id }),
  z.object({ type: z.literal("bill"), members, amount: money }),
  z.object({ type: z.literal("waive"), id, reason: line }),
  z.object({
    type: z.literal("dues"),
    member: id,
    billMonth: clubMonth.optional(),
    amount: money,
    date: day,
  }),
  z.object({
    type: z.literal("entry"),
    kind: z.enum(["income", "expense"]),
    label: line,
    amount: money,
    date: day,
  }),
  z.object({ type: z.literal("void"), id, reason: line }),
  z.object({ type: z.literal("lock"), locked: z.boolean() }),
  z.object({ type: z.literal("split"), payer: id, members, amount: money, label: line }),
  z.object({ type: z.literal("settle"), id, member: id }),
]);
export const clubRead = z.object({ groupId: id, month: clubMonth });
export const clubWrite = clubRead.extend({ revision: z.number().int().nonnegative(), op: clubOp });
export type ClubOp = z.infer<typeof clubOp>;
export type Person = {
  id: string;
  name: string;
  owner: boolean;
  offline?: boolean;
  archived?: boolean;
};
export type Meeting = {
  id: string;
  title: string;
  date: string;
  time: string;
  place: string;
  cancelled: boolean;
  answers: Record<string, string>;
  present: string[];
};
export type Post = {
  id: string;
  author: string;
  body: string;
  notice: boolean;
  read: string[];
  at: string;
};
export type Poll = {
  id: string;
  title: string;
  options: string[];
  votes: Record<string, number>;
  closed: boolean;
};
export type Bill = { id: string; member: string; month: string; amount: number; waived?: string };
export type Entry = {
  id: string;
  month: string;
  date: string;
  kind: "income" | "expense" | "dues";
  amount: number;
  member?: string;
  billMonth?: string;
  label: string;
  voided?: string;
};
export type Split = {
  id: string;
  month: string;
  label: string;
  payer: string;
  cancelled?: string;
  amount: number;
  parts: { member: string; amount: number; settled: boolean }[];
};
export type ClubState = {
  staff: string[];
  paused?: string[];
  goal?: NonNullable<Extract<ClubOp, { type: "goal" }>["plan"]>;
  guests: Person[];
  events: Meeting[];
  posts: Post[];
  polls: Poll[];
  bills: Bill[];
  entries: Entry[];
  splits: Split[];
  locks: string[];
};
export type ClubRecord = {
  me: string;
  leader: boolean;
  name: string;
  monthly: number;
  invite: string | null;
  people: Person[];
  waiting: { id: string; name: string }[];
  revision: number;
  payload: ClubState | null;
};
export const won = (n: number) => n.toLocaleString("ko-KR") + "원";
export function koreaToday() {
  return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
}
export function shareCost(amount: number, members: string[], payer: string) {
  return members.map((member, i) => {
    const part = Math.floor(amount / members.length) + (i < amount % members.length ? 1 : 0);
    return { member, amount: part, settled: payer === member || part === 0 };
  });
}
export function csvRows(rows: (string | number)[][]) {
  return (
    "\ufeff" +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const v =
              typeof cell === "string" && /^(?:[\r\n\t]|\s*[=+@-])/.test(cell)
                ? "'" + cell
                : String(cell);
            return '"' + v.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n")
  );
}

export function savings(plan: NonNullable<ClubState["goal"]>, balance: number) {
  const ready = Math.min(plan.total, Math.max(0, balance - plan.reserve));
  const shortfall = plan.total - ready;
  return { ready, shortfall, installment: Math.ceil(shortfall / plan.people / plan.rounds) };
}

export const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const ids = (f: FormData) => f.getAll("members").map(String);
