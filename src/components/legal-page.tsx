import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BUSINESS } from "@/lib/business-info";

/** 이용약관 · 개인정보처리방침 · 취소·환불 규정 공통 틀 */
export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <nav
        aria-label="법적 고지"
        className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
      >
        <Link to="/terms" className="hover:text-foreground" activeProps={{ className: "font-bold text-foreground" }}>
          이용약관
        </Link>
        <Link to="/privacy" className="hover:text-foreground" activeProps={{ className: "font-bold text-foreground" }}>
          개인정보처리방침
        </Link>
        <Link to="/refund" className="hover:text-foreground" activeProps={{ className: "font-bold text-foreground" }}>
          취소·환불 규정
        </Link>
      </nav>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
      <p className="mt-2 text-xs text-muted-foreground tabular-nums">
        시행일 {BUSINESS.legalEffectiveDate} · {BUSINESS.companyName}
      </p>
      {intro && <div className="mt-4 text-sm leading-relaxed text-muted-foreground">{intro}</div>}
      <div className="mt-8 space-y-8">{children}</div>
    </div>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">{title}</h2>
      <div className="mt-2.5 space-y-2.5 text-sm leading-relaxed break-keep text-foreground/85 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

/** 좁은 화면에서도 깨지지 않도록 표 대신 쓰는 항목 묶음 */
export function LegalFacts({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-border rounded-lg border border-border bg-card">
      {rows.map((row) => (
        <div key={row.label} className="grid gap-1 px-3.5 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-xs font-bold text-foreground sm:text-sm">{row.label}</dt>
          <dd className="min-w-0 text-sm leading-relaxed text-foreground/85">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 사실 확인이 끝나지 않은 항목 표시 */
export function NeedsCheck({ children }: { children?: ReactNode }) {
  return (
    <span className="rounded bg-accent px-1 py-0.5 text-xs font-bold text-accent-foreground">
      [확인 필요{children ? `: ${String(children)}` : ""}]
    </span>
  );
}
