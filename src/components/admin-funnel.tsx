import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getFunnelStats, type FunnelReport } from "@/lib/funnel.functions";
import { FUNNEL_STEP_LABEL } from "@/lib/funnel";

const PERIODS = [
  { v: 7, label: "최근 7일" },
  { v: 30, label: "최근 30일" },
  { v: 0, label: "전체 기간" },
] as const;

export function AdminFunnel() {
  const fetchStats = useServerFn(getFunnelStats);
  const [days, setDays] = useState<7 | 30 | 0>(7);
  const [tourId, setTourId] = useState<string>("");
  const [report, setReport] = useState<FunnelReport | null>(null);
  const [tours, setTours] = useState<FunnelReport["tours"]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(d = days, t = tourId) {
    setLoading(true);
    setError("");
    try {
      const r = await fetchStats({ data: { days: d, tourId: t || null } });
      setReport(r);
      if (!t) setTours(r.tours);
    } catch (e) {
      setError(e instanceof Error ? e.message : "통계를 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }

  const max = report?.stats[0]?.sessions ?? 0;

  return (
    <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BarChart3 className="h-5 w-5 text-primary" aria-hidden="true" />
            좌석 선택 → 예약 접수 퍼널 전환율
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            지정좌석제 회차의 방문 세션 기준 단계별 전환율입니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <Button
              key={p.v}
              size="sm"
              variant={days === p.v ? "default" : "outline"}
              onClick={() => {
                setDays(p.v);
                if (report) void load(p.v, tourId);
              }}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <select
          aria-label="투어 선택"
          className="flex h-10 flex-1 rounded-lg border border-input bg-card px-3 text-sm shadow-2xs"
          value={tourId}
          onChange={(e) => {
            setTourId(e.target.value);
            void load(days, e.target.value);
          }}
        >
          <option value="">전체 지정좌석 투어</option>
          {tours.map((t) => (
            <option key={t.id} value={t.id}>
              {t.departDate} · {t.title}
            </option>
          ))}
        </select>

        <Button onClick={() => load()} disabled={loading} className="sm:w-40">
          {loading ? "집계 중..." : report ? "지표 새로고침" : "전환율 조회"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      )}

      {report && (
        <ol className="mt-4 grid gap-3 tabular-nums sm:grid-cols-3">
          {report.stats.map((s, i) => (
            <li key={s.step} className="rounded-lg border border-border/80 bg-secondary/30 p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  STEP {i + 1} · {FUNNEL_STEP_LABEL[s.step]}
                </span>
                <span className="text-lg font-bold text-foreground">
                  {s.sessions.toLocaleString()}명
                </span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${max ? (s.sessions / max) * 100 : 0}%` }}
                />
              </div>
              {i > 0 ? (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  직전 대비 <strong className="text-foreground">{s.fromPrev ?? "-"}%</strong> · 이탈{" "}
                  {s.fromPrev === null ? "-" : Math.round((100 - s.fromPrev) * 10) / 10}% · 시작
                  대비 <strong className="text-primary">{s.fromStart ?? "-"}%</strong>
                </p>
              ) : (
                <p className="mt-2 text-[11px] text-muted-foreground">기준 모수 (100%)</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
