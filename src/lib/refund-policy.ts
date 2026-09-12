/** 취소 · 환불 정책 (한국시간 기준). 화면과 서버가 같은 계산을 공유합니다. */

export const REFUND_POLICY_RULES = [
  "출발일 3일 전 17:00까지 취소 — 전액 환불",
  "출발일 2일 전 17:00까지 취소 — 50% 환불 (취소 수수료 50%)",
  "출발일 1일 전 ~ 당일 취소 — 환불 불가",
  "최소출발인원 미달로 투어가 취소되면 결제 금액 전액을 환불해 드려요.",
] as const;

export const MEETING_NOTICE = "집합시간 5분 전 도착 필수, 미도착 시 개별합류";

/** 한국시간 17:00 = UTC 08:00 */
function deadlineUtc(departDate: string, daysBefore: number) {
  const [y = 1970, m = 1, d = 1] = departDate.split("-").map(Number);
  return Date.UTC(y, m - 1, d, 8, 0, 0) - daysBefore * 24 * 60 * 60 * 1000;
}

export type RefundQuote = {
  rate: number; // 0 · 50 · 100
  amount: number;
  label: string;
  reason: string;
};

/** 결제 금액과 출발일로 환불 금액을 계산합니다. */
export function quoteRefund(totalPrice: number, departDate: string | null, now: Date = new Date()): RefundQuote {
  if (!departDate) {
    return { rate: 100, amount: totalPrice, label: "전액 환불", reason: "출발일 정보 없음" };
  }
  const t = now.getTime();
  if (t <= deadlineUtc(departDate, 3)) {
    return { rate: 100, amount: totalPrice, label: "전액 환불", reason: "출발 3일 전 17시 이전 취소" };
  }
  if (t <= deadlineUtc(departDate, 2)) {
    return {
      rate: 50,
      amount: Math.floor(totalPrice / 2),
      label: "50% 환불 (수수료 50%)",
      reason: "출발 2일 전 17시 이전 취소",
    };
  }
  return { rate: 0, amount: 0, label: "환불 불가", reason: "출발 1일 전 이후 취소" };
}

/** 관리자 취소(최소출발인원 미달 등)는 정책 예외로 전액 환불입니다. */
export function fullRefund(totalPrice: number): RefundQuote {
  return { rate: 100, amount: totalPrice, label: "전액 환불", reason: "투어 취소 (최소출발인원 미달)" };
}
