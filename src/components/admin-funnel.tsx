import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { getFunnelStats, type FunnelReport } from "@/lib/funnel.functions";
import { FUNNEL_STEP_LABEL } from "@/lib/funnel";

const PERIODS = [
  { v: 7, label: "최근 7일" },
  { v: 30, label: "최근 30일" },
  { v: 0, label: "전체" },
] as const;

export function AdminFunnel({ code }: { code: string }) {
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
      const r = await fetchStats({ data: { code, days: d, tourId: t || null } });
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
    <section className="mt-8 rounded-2xl border bg-card p-5 shadow-sm">
      <h2 className="text-xl">좌석 선택 → 예약 전환율</h2>
      <p className="mt-1 text-sm text-muted-foreground">좌석 지정 투어에서 방문자(세션) 기준으로 집계해요.</p>

      <div className="mt-4 flex flex-wrap gap-2">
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

      <select
        aria-label="투어 선택"
        className="mt-3 h-11 w-full rounded-md border bg-background px-3 text-sm"
        value={tourId}
        onChange={(e) => {
          setTourId(e.target.value);
          void load(days, e.target.value);
        }}
      >
        <option value="">전체 투어</option>
        {tours.map((t) => (
          <option key={t.id} value={t.id}>
            {t.departDate} · {t.title}
          </option>
        ))}
      </select>

      <Button className="mt-3 w-full" onClick={() => load()} disabled={loading}>
        {loading ? "불러오는 중..." : report ? "새로고침" : "전환율 불러오기"}
      </Button>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}

      {report && (
        <ol className="mt-5 space-y-3">
          {report.stats.map((s, i) => (
            <li key={s.step} className="rounded-xl border p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">
                  {i + 1}. {FUNNEL_STEP_LABEL[s.step]}
                </span>
                <span className="text-lg font-semibold">{s.sessions.toLocaleString()}명</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-primary" style={{ width: `${max ? (s.sessions / max) * 100 : 0}%` }} />
              </div>
              {i > 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  이전 단계 대비 {s.fromPrev ?? "-"}% · 이탈 {s.fromPrev === null ? "-" : Math.round((100 - s.fromPrev) * 10) / 10}% · 시작 대비 {s.fromStart ?? "-"}%
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
