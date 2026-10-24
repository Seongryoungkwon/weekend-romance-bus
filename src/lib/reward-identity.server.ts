import { IDENTITY_ERROR, matchesReservationPhone } from "@/lib/reward-identity";

/** Only called inside server handlers; browser storage is never identity evidence. */
export async function verifyRewardIdentity(data: { reservationNumber: string; phone: string }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: reservation, error } = await supabaseAdmin
    .from("reservations")
    .select("phone, traveler_phone, customer_name, traveler_name")
    .eq("reservation_number", data.reservationNumber)
    .maybeSingle();
  if (error || !reservation || !matchesReservationPhone(reservation, data.phone)) {
    throw new Error(IDENTITY_ERROR);
  }
  return reservation;
}