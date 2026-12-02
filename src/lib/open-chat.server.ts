import { canSeeOpenChat } from "@/lib/reservation-detail";

/**
 * 오픈채팅 주소는 공개 투어 정보에 없고 tour_chat_links(서버 전용)에만 있습니다.
 * 호출하는 쪽에서 먼저 본인확인(예약번호+연락처) 또는 결제 확인(paymentKey)을 마쳐야 합니다.
 */
export async function openChatUrlForReservation(row: {
  tour_id: string;
  status: string;
  payment_status: string;
}): Promise<string> {
  if (!canSeeOpenChat(row)) return "";
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("tour_chat_links").select("url").eq("tour_id", row.tour_id).maybeSingle();
  return data?.url ?? "";
}
