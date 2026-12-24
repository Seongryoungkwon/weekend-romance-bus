import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { travelDb } from "./group-rpc";
import { beforeGroupMigration, operationalInventory } from "./pre-group.server";
import { fullRefund } from "./refund-policy";
import { koreaToday } from "./reviews";
import type { TourCancelReason, TourCancelResult } from "./tour-cancel";

type Client = SupabaseClient<Database>;
type Refund = (paymentKey: string, reason: string) => Promise<unknown>;

const REASON_TEXT: Record<TourCancelReason, string> = {
  minimum: "투어 취소 (최소출발인원 미달)",
  operation: "투어 취소 (여행사 사정)",
};

/**
 * 투어 전체 취소와 전액 환불.
 * 먼저 회차를 취소 상태로 바꿔 새 예약을 막은 뒤 예약을 한 건씩 처리합니다.
 * 한 건이 실패해도 나머지는 계속 처리하고, 남은 예약은 다시 실행해 이어서 처리합니다.
 */
export async function cancelWholeTour(
  db: Client,
  refund: Refund,
  tourId: string,
  reason: TourCancelReason,
): Promise<TourCancelResult> {
  const { data: tour, error: tourError } = await db
    .from("tours")
    .select("status, min_departure_count, depart_date")
    .eq("id", tourId)
    .maybeSingle();
  if (tourError || !tour) throw new Error("투어를 찾을 수 없어요.");

  // 이미 취소된 회차는 남은 예약의 환불을 이어서 처리하는 경우입니다.
  if (tour.status !== "cancelled") {
    if (!["open", "closed"].includes(tour.status) || tour.depart_date < koreaToday())
      throw new Error("이미 끝난 투어는 취소할 수 없어요.");
    if (reason === "minimum") {
      const live = (await operationalInventory(db, [tourId])).get(tourId);
      if (!live || live.paid >= tour.min_departure_count || live.approved)
        throw new Error("최소 인원과 출발 승인을 다시 확인해 주세요. 현재 미달 취소할 수 없어요.");
    }
    const closed = await db.from("tours").update({ status: "cancelled" }).eq("id", tourId);
    if (closed.error)
      throw new Error("회차를 취소 상태로 바꾸지 못했어요. 환불은 시작하지 않았어요.");
  }

  const { data: reservations, error } = await db
    .from("reservations")
    .select("id, reservation_number, phone, total_price, payment_status, payment_key")
    .eq("tour_id", tourId)
    .neq("status", "cancelled");
  if (error)
    throw new Error("회차는 취소했지만 예약 목록을 읽지 못했어요. 남은 환불을 다시 실행해 주세요.");

  const result: TourCancelResult = { cancelled: 0, refunded: 0, failed: [] };
  const text = REASON_TEXT[reason];
  for (const r of reservations ?? []) {
    try {
      const paid = r.payment_status === "paid";
      const amount = paid ? fullRefund(r.total_price).amount : 0;
      if (paid && r.payment_key) {
        const claim = await travelDb(db).rpc("travel_begin_refund", {
          p_id: r.id,
          p_amount: amount,
          p_rate: 100,
          p_reason: text,
        });
        if (claim.error && !(await beforeGroupMigration(db, claim.error)))
          throw new Error(claim.error.message);
        await refund(r.payment_key, `${text} · 전액 환불`);
      }
      const saved = await db.rpc("cancel_reservation_with_refund", {
        p_reservation_number: r.reservation_number,
        p_phone: r.phone,
        p_refund_amount: amount,
        p_refund_rate: paid ? 100 : 0,
        p_reason: text,
      });
      if (saved.error) throw new Error(saved.error.message);
      result.cancelled += 1;
      result.refunded += amount;
    } catch (e) {
      console.error("tour cancel failed", r.reservation_number, e);
      result.failed.push(r.reservation_number);
    }
  }
  return result;
}
