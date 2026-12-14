import {
  IDENTITY_ERROR,
  UNPAID_IDENTITY_ERROR,
  isPaidActiveReservation,
  matchesReservationPhone,
} from "@/lib/reward-identity";

/** Only called inside server handlers; browser storage is never identity evidence. */
export async function verifyRewardIdentity(
  data: { reservationNumber: string; phone: string },
  options: { requirePaid?: boolean } = {},
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: reservation, error } = await supabaseAdmin
    .from("reservations")
    .select("phone, traveler_phone, customer_name, traveler_name, status, payment_status")
    .eq("reservation_number", data.reservationNumber)
    .maybeSingle();
  if (error || !reservation || !matchesReservationPhone(reservation, data.phone)) {
    throw new Error(IDENTITY_ERROR);
  }
  // 결제하지 않은 임시 예약에 남의 번호를 적어 혜택을 들여다보지 못하게 합니다.
  if (options.requirePaid && !isPaidActiveReservation(reservation)) {
    throw new Error(UNPAID_IDENTITY_ERROR);
  }
  return reservation;
}