export const FUNNEL_STEPS = [
  "seat_select_start",
  "seat_select_complete",
  "reservation_submitted",
  "payment_completed",
] as const;
export type FunnelStep = (typeof FUNNEL_STEPS)[number];

export const FUNNEL_STEP_LABEL: Record<FunnelStep, string> = {
  seat_select_start: "좌석 선택 시작",
  seat_select_complete: "좌석 선택 완료",
  reservation_submitted: "예약 접수 완료",
  payment_completed: "결제 완료",
};

export type FunnelStat = {
  step: FunnelStep;
  sessions: number;
  /** 바로 앞 단계 대비 전환율(%) — 첫 단계는 null */
  fromPrev: number | null;
  /** 첫 단계 대비 전환율(%) */
  fromStart: number | null;
};

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);

/** 단계별 고유 세션 수와 전환율을 계산합니다. */
export function computeFunnel(events: { session_id: string; step: string }[]): FunnelStat[] {
  const sets = new Map<FunnelStep, Set<string>>(FUNNEL_STEPS.map((s) => [s, new Set()]));
  for (const e of events) sets.get(e.step as FunnelStep)?.add(e.session_id);
  const counts: number[] = FUNNEL_STEPS.map((s) => sets.get(s)!.size);
  const at = (i: number) => counts[i] ?? 0;
  return FUNNEL_STEPS.map((step, i) => ({
    step,
    sessions: at(i),
    fromPrev: i === 0 ? null : pct(at(i), at(i - 1)),
    fromStart: pct(at(i), at(0)),
  }));
}

const KEY = "nb_funnel_session";
export function funnelSessionId(): string {
  let id = sessionStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(KEY, id);
  }
  return id;
}
