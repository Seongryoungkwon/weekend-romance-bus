import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** 예약이 결제 완료로 바뀐 직후의 공통 처리 (토스 승인과 계좌이체 입금 확인이 함께 씁니다). */
export async function afterReservationPaid(
  supabaseAdmin: SupabaseClient<Database>,
  reservationNumber: string,
) {
  // 리워드 할인 코드를 사용한 예약이면 코드를 사용 처리합니다.
  await supabaseAdmin.rpc("redeem_reward_code", { p_reservation_number: reservationNumber });

  // 친구 초대로 들어온 예약이면 추천인 · 신규 예약자 양쪽에 할인 코드를 발급합니다.
  const { issueInviteRewards } = await import("@/lib/referrals.functions");
  await issueInviteRewards();

  // 좌석 선택 퍼널: 예약 접수 이벤트가 있는 세션에 결제 완료를 기록합니다.
  const { data: submitted } = await supabaseAdmin
    .from("funnel_events")
    .select("session_id, tour_id")
    .eq("reservation_number", reservationNumber)
    .eq("step", "reservation_submitted")
    .limit(1)
    .maybeSingle();
  if (submitted) {
    await supabaseAdmin.from("funnel_events").insert({
      session_id: submitted.session_id,
      tour_id: submitted.tour_id,
      step: "payment_completed",
      reservation_number: reservationNumber,
    });
  }
}
