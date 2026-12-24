import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { travelDb } from "./group-rpc";
import { beforeGroupMigration } from "./pre-group.server";
import type { RefundQuote } from "./refund-policy";
import { friendlyReservationError as friendly } from "./reservation-detail";

type Client = SupabaseClient<Database>;
export type Refund = (paymentKey: string, reason: string, amount?: number) => Promise<unknown>;

export const CANCEL_COLUMNS =
  "id, reservation_number, phone, total_price, status, payment_status, payment_method, payment_key";

export type CancelTarget = {
  id: string;
  reservation_number: string;
  phone: string;
  total_price: number;
  status: string;
  payment_status: string;
  payment_method: string;
  payment_key: string | null;
};

/**
 * 예약 한 건 취소. 고객 취소, 관리자 취소, 투어 전체 취소가 모두 이 함수를 씁니다.
 * - 토스 결제: 먼저 환불하고, 성공한 뒤에 좌석을 반환합니다.
 * - 계좌이체: 바로 취소하고, 환불할 금액은 DB 트리거가 "송금 필요"로 남깁니다.
 */
export async function cancelOneReservation(
  db: Client,
  refund: Refund,
  r: CancelTarget,
  quote: Pick<RefundQuote, "amount" | "rate" | "reason">,
  pgReason: string,
) {
  const paid = r.payment_status === "paid";
  const amount = paid ? quote.amount : 0;
  const rate = paid ? quote.rate : 0;

  if (r.payment_method === "bank_transfer") {
    const { data, error } = await db.rpc("cancel_bank_reservation", {
      p_reservation_number: r.reservation_number,
      p_phone: r.phone,
      p_expected_paid: paid,
      p_refund_amount: amount,
      p_refund_rate: rate,
      p_reason: quote.reason,
    });
    if (error) throw new Error(friendly(error.message));
    return { row: data, refunded: amount };
  }

  if (paid && r.payment_key && r.status !== "cancelled") {
    const claim = await travelDb(db).rpc("travel_begin_refund", {
      p_id: r.id,
      p_amount: amount,
      p_rate: rate,
      p_reason: quote.reason,
    });
    if (claim.error && !(await beforeGroupMigration(db, claim.error)))
      throw new Error(
        "환불 처리 여부를 확인 중입니다. 중복 취소하지 말고 예약 내역을 확인해 주세요.",
      );
    if (amount > 0)
      await refund(r.payment_key, pgReason, amount < r.total_price ? amount : undefined);
  }

  const { data, error } = await db.rpc("cancel_reservation_with_refund", {
    p_reservation_number: r.reservation_number,
    p_phone: r.phone,
    p_refund_amount: amount,
    p_refund_rate: rate,
    p_reason: quote.reason,
  });
  if (error) throw new Error(friendly(error.message));
  return { row: data, refunded: amount };
}
