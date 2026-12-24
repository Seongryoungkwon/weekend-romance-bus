import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { operationalInventory } from "./pre-group.server";
import { fullRefund } from "./refund-policy";
import { CANCEL_COLUMNS, cancelOneReservation, type Refund } from "./reservation-cancel.server";
import { koreaToday } from "./reviews";
import type { TourCancelReason, TourCancelResult } from "./tour-cancel";

type Client = SupabaseClient<Database>;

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
    .select(CANCEL_COLUMNS)
    .eq("tour_id", tourId)
    .neq("status", "cancelled");
  if (error)
    throw new Error("회차는 취소했지만 예약 목록을 읽지 못했어요. 남은 환불을 다시 실행해 주세요.");

  const result: TourCancelResult = { cancelled: 0, refunded: 0, toTransfer: 0, failed: [] };
  const text = REASON_TEXT[reason];
  for (const r of reservations ?? []) {
    try {
      const { refunded } = await cancelOneReservation(
        db,
        refund,
        r,
        { ...fullRefund(r.total_price), reason: text },
        `${text} · 전액 환불`,
      );
      result.cancelled += 1;
      if (r.payment_method === "bank_transfer") result.toTransfer += refunded;
      else result.refunded += refunded;
    } catch (e) {
      console.error("tour cancel failed", r.reservation_number, e);
      result.failed.push(r.reservation_number);
    }
  }
  return result;
}
