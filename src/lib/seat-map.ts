/**
 * 28인승 우등 버스 좌석 배치 (순수 함수).
 * 1~8열: [1인석] 통로 [2인석 2개] → 좌석번호 3r-2 가 1인석, 3r-1·3r 이 2인석.
 * 맨 뒷줄: 25~28번 4석. 맨 앞줄 = 1~3번.
 * DB 함수 public.seat_surcharge_for 와 같은 규칙을 따릅니다.
 */
export type SeatLayout = "free" | "premium28";

export const SEAT_LAYOUT_LABEL: Record<SeatLayout, string> = {
  free: "자유석",
  premium28: "28인승 우등 (1+2열)",
};

export const PREMIUM28_SEATS = 28;

/** 화면용 줄 배치: null 은 통로 */
export function premium28Rows(): (number | null)[][] {
  const rows: (number | null)[][] = [];
  for (let r = 1; r <= 8; r++) rows.push([3 * r - 2, null, 3 * r - 1, 3 * r]);
  rows.push([25, 26, 27, 28]);
  return rows;
}

export function isFrontSeat(seat: number) {
  return seat >= 1 && seat <= 3;
}

export function isSingleSeat(seat: number) {
  return seat >= 1 && seat <= 24 && seat % 3 === 1;
}

export function seatSurcharge(seat: number, front: number, single: number) {
  if (seat < 1 || seat > 24) return 0;
  return (isFrontSeat(seat) ? front : 0) + (isSingleSeat(seat) ? single : 0);
}

export function totalSeatSurcharge(seats: number[], front: number, single: number) {
  return seats.reduce((sum, s) => sum + seatSurcharge(s, front, single), 0);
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
