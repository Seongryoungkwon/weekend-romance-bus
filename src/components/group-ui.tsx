import type { ReactNode } from "react";
import { channels } from "@/lib/group-travel";

export const field =
  "mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 py-2 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary";
export const action =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-50";
export const ghost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent disabled:opacity-50";
export const note = "text-sm leading-relaxed text-muted-foreground";
export function Panel({
  title,
  children,
  extra,
}: {
  title: string;
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {extra}
      </header>
      {children}
    </section>
  );
}
export function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-secondary/70 p-3 tabular-nums">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-1 break-words text-lg font-bold tracking-tight">{children}</div>
    </div>
  );
}
export function FromChannel() {
  return (
    <label className="text-sm font-semibold">
      처음 알게 된 경로
      <select className={field} name="channel">
        {channels.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
