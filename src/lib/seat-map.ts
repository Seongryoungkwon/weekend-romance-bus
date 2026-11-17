/**
 * 28인승 우등 버스 좌석 배치 (순수 함수).
 * premium28: 운전석 기준 [1인석] 통로 [2인석]
 * premium28_21: 운전석 기준 [2인석] 통로 [1인석]
 * 1~8열은 각각 3석, 맨 뒷줄은 25~28번 4석. 맨 앞줄 = 1~3번.
 * DB 함수 public.seat_surcharge_for 와 같은 규칙을 따릅니다.
 */
export type AssignedSeatLayout = "premium28" | "premium28_21";
export type SeatLayout = "free" | AssignedSeatLayout;

export const SEAT_LAYOUT_LABEL: Record<SeatLayout, string> = {
  free: "자유석",
  premium28: "28인승 우등 · 운전석 1+2",
  premium28_21: "28인승 우등 · 운전석 2+1",
};

export const PREMIUM28_SEATS = 28;

export function isAssignedSeatLayout(layout: string): layout is AssignedSeatLayout {
  return layout === "premium28" || layout === "premium28_21";
}

/** 지정석 버스는 차량 규격에 맞춰 항상 28석으로 저장합니다. */
export function seatCountForLayout(layout: SeatLayout, requested: number) {
  return isAssignedSeatLayout(layout) ? PREMIUM28_SEATS : requested;
}

/** 화면용 줄 배치: null 은 통로 */
export function premium28Rows(layout: AssignedSeatLayout = "premium28"): (number | null)[][] {
  const rows: (number | null)[][] = [];
  for (let r = 1; r <= 8; r++) {
    rows.push(
      layout === "premium28_21"
        ? [3 * r - 2, 3 * r - 1, null, 3 * r]
        : [3 * r - 2, null, 3 * r - 1, 3 * r],
    );
  }
  rows.push([25, 26, 27, 28]);
  return rows;
}

export function isFrontSeat(seat: number) {
  return seat >= 1 && seat <= 3;
}

/** 맨 뒷줄(25~28번) — 할인 좌석 */
export function isRearSeat(seat: number) {
  return seat >= 25 && seat <= 28;
}

export function isSingleSeat(seat: number, layout: AssignedSeatLayout = "premium28") {
  if (seat < 1 || seat > 24) return false;
  return layout === "premium28_21" ? seat % 3 === 0 : seat % 3 === 1;
}

export function seatSurcharge(
  seat: number,
  front: number,
  single: number,
  layout: AssignedSeatLayout = "premium28",
  rear = 0,
) {
  if (isRearSeat(seat)) return rear > 0 ? -rear : 0;
  if (seat < 1 || seat > 24) return 0;
  return (isFrontSeat(seat) ? front : 0) + (isSingleSeat(seat, layout) ? single : 0);
}

export function totalSeatSurcharge(
  seats: number[],
  front: number,
  single: number,
  layout: AssignedSeatLayout = "premium28",
  rear = 0,
) {
  return seats.reduce((sum, s) => sum + seatSurcharge(s, front, single, layout, rear), 0);
}

/** 좌석 하나를 누를 때: 이미 고른 좌석이면 해제, 아니면 인원수 안에서만 추가 */
export function toggleSeat(selected: number[], seat: number, headcount: number, taken: number[]): number[] {
  if (taken.includes(seat)) return selected;
  if (selected.includes(seat)) return selected.filter((s) => s !== seat);
  if (selected.length >= headcount) return selected;
  return [...selected, seat].sort((a, b) => a - b);
}

export function seatsLabel(seats: number[]) {
  return seats.length ? [...seats].sort((a, b) => a - b).map((s) => `${s}번`).join(", ") : "";
}
