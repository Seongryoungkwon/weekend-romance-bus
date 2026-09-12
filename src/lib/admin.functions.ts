import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fullRefund } from "@/lib/refund-policy";

const codeSchema = z.object({ code: z.string().trim().min(4).max(100) });
const cancelTourSchema = codeSchema.extend({ tourId: z.string().uuid() });

export type UnderMinimumTour = {
  id: string;
  title: string;
  region: string;
  departDate: string;
  price: number;
  totalSeats: number;
  remainingSeats: number;
  reservedCount: number;
  minDepartureCount: number;
  status: string;
  paidReservations: number;
};

function assertCode(code: string) {
  const expected = process.env["ADMIN_ACCESS_CODE"];
  if (!expected) throw new Error("관리자 접속 코드가 설정되지 않았어요.");
  if (code !== expected) throw new Error("관리자 접속 코드가 올바르지 않아요.");
}

/** 예약 인원이 최소출발인원 미만인 투어 목록 */
export const listUnderMinimumTours = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => codeSchema.parse(data))
  .handler(async ({ data }): Promise<UnderMinimumTour[]> => {
    assertCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("expire_unpaid_reservations");

    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, region, depart_date, price, total_seats, remaining_seats, min_departure_count, status")
      .in("status", ["open", "closed"])
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);

    const { data: reservations } = await supabaseAdmin
      .from("reservations")
      .select("tour_id, headcount, payment_status, status");

    const paidByTour = new Map<string, number>();
    for (const r of reservations ?? []) {
      if (r.status === "cancelled") continue;
      if (r.payment_status !== "paid") continue;
      paidByTour.set(r.tour_id, (paidByTour.get(r.tour_id) ?? 0) + r.headcount);
    }

    return (tours ?? [])
      .map((t) => ({
        id: t.id,
        title: t.title,
        region: t.region,
        departDate: t.depart_date,
        price: t.price,
        totalSeats: t.total_seats,
        remainingSeats: t.remaining_seats,
        reservedCount: Math.max(0, t.total_seats - t.remaining_seats),
        minDepartureCount: t.min_departure_count,
        status: t.status,
        paidReservations: paidByTour.get(t.id) ?? 0,
      }))
      .filter((t) => t.reservedCount < t.minDepartureCount);
  });

/** 최소출발인원 미달 투어 취소 — 정책 예외로 결제 건 전액 환불 */
export const cancelTourByAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => cancelTourSchema.parse(data))
  .handler(async ({ data }): Promise<{ cancelled: number; refunded: number }> => {
    assertCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: reservations, error } = await supabaseAdmin
      .from("reservations")
      .select("reservation_number, phone, total_price, payment_status, payment_key, status")
      .eq("tour_id", data.tourId)
      .neq("status", "cancelled");
    if (error) throw new Error(error.message);

    let refunded = 0;
    for (const r of reservations ?? []) {
      const quote = fullRefund(r.total_price);
      if (r.payment_status === "paid" && r.payment_key) {
        const { cancelTossPayment } = await import("@/lib/toss.server");
        await cancelTossPayment(r.payment_key, "최소출발인원 미달로 투어 취소 (전액 환불)");
        refunded += quote.amount;
      }
      await supabaseAdmin.rpc("cancel_reservation_with_refund", {
        p_reservation_number: r.reservation_number,
        p_phone: r.phone,
        p_refund_amount: r.payment_status === "paid" ? quote.amount : 0,
        p_refund_rate: r.payment_status === "paid" ? 100 : 0,
        p_reason: quote.reason,
      });
    }

    await supabaseAdmin.from("tours").update({ status: "cancelled" }).eq("id", data.tourId);

    return { cancelled: (reservations ?? []).length, refunded };
  });

export type AdminTourChat = {
  id: string;
  title: string;
  region: string;
  departDate: string;
  status: string;
  openChatUrl: string;
};

/** 투어 목록 (오픈채팅 링크 관리용) */
export const listToursForChat = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => codeSchema.parse(data))
  .handler(async ({ data }): Promise<AdminTourChat[]> => {
    assertCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, region, depart_date, status, open_chat_url")
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      region: t.region,
      departDate: t.depart_date,
      status: t.status,
      openChatUrl: t.open_chat_url ?? "",
    }));
  });

/** 투어별 카카오톡 오픈채팅 링크 등록 · 수정 */
export const updateTourOpenChat = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    codeSchema
      .extend({
        tourId: z.string().uuid(),
        openChatUrl: z
          .string()
          .trim()
          .max(300)
          .refine((v) => v === "" || /^https?:\/\//.test(v), { message: "http(s)로 시작하는 주소를 입력해 주세요." }),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    assertCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("tours")
      .update({ open_chat_url: data.openChatUrl })
      .eq("id", data.tourId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** 발급된 재참여 리워드 코드 목록 */
export const listRewardCodesForAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => codeSchema.parse(data))
  .handler(async ({ data }) => {
    assertCode(data.code);
    const { issueRewardCodes, toRewardCode } = await import("@/lib/rewards.functions");
    await issueRewardCodes();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("reward_codes")
      .select(
        "code, discount_percent, issued_at, expires_at, used_at, used_reservation_number, source_reservation_number, customer_name, phone, tours ( title )",
      )
      .order("issued_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []).map((row) => toRewardCode(row as never));
  });
