import { z } from "zod";
import { formatPrice } from "./format";

/** minimum: 최소출발인원 미달, operation: 날씨·차량 등 여행사 사정 (출발 승인 뒤에도 가능) */
export const tourCancelReason = z.enum(["minimum", "operation"]);
export type TourCancelReason = z.infer<typeof tourCancelReason>;

export type TourCancelResult = {
  cancelled: number;
  /** 토스로 환불을 마친 금액 */
  refunded: number;
  /** 계좌이체 예약이라 직접 송금해야 하는 금액 */
  toTransfer: number;
  failed: string[];
};

export type CancellableTour = {
  id: string;
  title: string;
  departDate: string;
  /** 이미 취소했지만 처리하지 못한 예약이 남은 회차 */
  unfinished: boolean;
  approved: boolean;
  reservations: number;
  paidPeople: number;
  paidAmount: number;
};

export function cancelResultMessage(r: TourCancelResult) {
  const done =
    `예약 ${r.cancelled}건 처리 · 환불 ${formatPrice(r.refunded)}` +
    (r.toTransfer ? ` · 직접 송금 필요 ${formatPrice(r.toTransfer)} (예약 · 입금 탭)` : "");
  return r.failed.length
    ? `투어는 취소했지만 ${r.failed.length}건을 처리하지 못했어요 (${r.failed.join(", ")}). ${done}`
    : `투어를 취소했어요. ${done}`;
}
