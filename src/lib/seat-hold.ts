export type SeatHold = {
  status: string;
  payment_status: string;
  hold_expires_at: string | null;
};

/** 결제 대기 시간이 지난 미결제 예약인지 판단합니다 (DB의 expire_unpaid_reservations와 같은 조건). */
export function isHoldExpired(hold: SeatHold, nowMs: number): boolean {
  return (
    hold.status === "pending" &&
    hold.payment_status !== "paid" &&
    hold.hold_expires_at !== null &&
    new Date(hold.hold_expires_at).getTime() < nowMs
  );
}
