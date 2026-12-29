import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { field, ghost, action } from "./group-ui";
import { clubMonth, won, koreaToday, type ClubOp, type Person } from "@/lib/club";
import type { ClubView } from "@/lib/club-engine";

export type Tools = {
  view: ClubView;
  month: string;
  run: (op: ClubOp) => Promise<boolean>;
  lookup: (id: string) => string;
};
export const rows = "flex flex-wrap items-center justify-between gap-2";
export const card = "space-y-3 rounded-2xl border border-border p-4";
export const duo = "grid items-start gap-4 lg:grid-cols-2";
function todayIn(month: string) {
  const d = koreaToday();
  return d.startsWith(month) ? d : month + "-01";
}
export function PersonPicker({ people }: { people: Person[] }) {
  return (
    <fieldset className="space-y-2">
      <legend className="pb-1 text-sm font-semibold">대상 회원</legend>
      <div className="flex flex-wrap gap-2">
        {people.map((p) => (
          <label
            key={p.id}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-secondary px-3"
          >
            <input
              type="checkbox"
              name="members"
              defaultChecked
              value={p.id}
              className="size-5 accent-primary"
            />
            {p.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Amount({
  initial,
  cap = 100000000,
  label = "금액 (원)",
}: {
  initial?: number | undefined;
  cap?: number;
  label?: string;
}) {
  return (
    <label className="block">
      {label}
      <input
        type="number"
        inputMode="numeric"
        name="amount"
        required
        min={1}
        max={cap}
        defaultValue={initial}
        className={field}
      />
    </label>
  );
}
export function DateField({ month }: { month: string }) {
  const end = new Date(Date.parse(month + "-01") + 32 * 86400000);
  end.setUTCDate(0);
  return (
    <label className="block">
      날짜
      <input
        name="date"
        required
        className={field}
        type="date"
        min={month + "-01"}
        max={end.toISOString().slice(0, 10)}
        defaultValue={todayIn(month)}
      />
    </label>
  );
}
export function Form({
  submit,
  button,
  children,
}: {
  submit: (f: FormData) => Promise<boolean>;
  button: string;
  children: ReactNode;
}) {
  const [submitting, setSubmitting] = useState(false);
  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (submitting) return;
    setSubmitting(true);
    try {
      if (await submit(new FormData(form))) form.reset();
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <form onSubmit={handle} className="space-y-3 text-sm font-semibold">
      {children}
      <button className={action} type="submit" disabled={submitting}>
        {button}
      </button>
    </form>
  );
}
export function Copy({ text, label }: { text: string; label: string }) {
  return (
    <button
      type="button"
      className={ghost}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast.success("복사했어요. 보낼 곳에 붙여 넣으세요.");
        } catch {
          window.prompt("아래 내용을 길게 눌러 복사하세요.", text);
        }
      }}
    >
      {label}
    </button>
  );
}
export function TextField({
  label,
  name,
  limit = 80,
  placeholder = "",
}: {
  label: string;
  name: string;
  limit?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      {label}
      <input className={field} required name={name} maxLength={limit} placeholder={placeholder} />
    </label>
  );
}

export function ClubSummary({
  view,
  lookup,
  month,
  pending,
  select,
}: Pick<Tools, "view" | "lookup" | "month"> & { pending: boolean; select: (m: string) => void }) {
  const { name, leader, manager, finance: f, me, people } = view;
  const balance = f.opening + f.income + f.dues - f.expense;
  return (
    <div className="rounded-3xl bg-navy p-4 text-navy-foreground sm:p-7">
      <div className={rows}>
        <div>
          <p className="mb-1 text-sm text-sky-200">
            {lookup(me)} · {leader ? "총무" : manager ? "운영진" : "회원"} · 활동 회원{" "}
            {people.filter((p) => !p.archived).length}명
          </p>
          <h2 className="text-2xl font-bold tracking-tight">{name}</h2>
        </div>
        <input
          aria-label="조회 월"
          className="min-h-11 max-w-full rounded-xl bg-white px-3 text-base font-semibold text-navy"
          type="month"
          min="2000-01"
          max="2099-12"
          disabled={pending}
          value={month}
          onChange={(e) => {
            if (clubMonth.safeParse(e.target.value).success) select(e.target.value);
          }}
        />
      </div>
      <div aria-live="polite" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[
          [month + " 잔액", won(balance)],
          ["이달 걷은 회비", won(f.dues)],
          ["미납 합계 · 이월 포함", won(f.outstanding)],
        ].map(([k, v], i) => (
          <div
            key={k}
            className={
              "rounded-xl bg-white/10 p-2 sm:p-3 " + (i === 2 ? "col-span-2 sm:col-span-1" : "")
            }
          >
            <p className="text-sm text-sky-100">{k}</p>
            <b className="text-lg tabular-nums sm:text-2xl">{v}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
