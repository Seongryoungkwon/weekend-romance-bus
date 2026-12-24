import { isHoldExpired } from "./seat-hold";
import { coverOrDefault } from "@/lib/tour-content";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  RESERVATION_COLUMNS,
  RESERVATION_ERRORS,
  TOUR_COLUMNS,
  friendlyReservationError as friendly,
  toPayerDetail,
  type ReservationDetail,
  type ReservationRow,
  type TourRow,
} from "@/lib/reservation-detail";
import { isLegacyReservationNumber, normalizeReservationNumber } from "@/lib/reservation-number";

const PAID_LOOKUP_ERROR = "결제 내역은 예약 조회에서 확인해 주세요.";

const numberSchema = z.object({
  reservationNumber: z.string().trim().min(4).max(40).transform(normalizeReservationNumber),
});

const confirmSchema = z.object({
  paymentKey: z.string().trim().min(1).max(200),
  orderId: z.string().trim().min(4).max(64).transform(normalizeReservationNumber),
  amount: z.number().int().min(0),
});

export type PaymentIntent = {
  reservationNumber: string;
  orderName: string;
  amount: number;
  headcount: number;
  status: string;
  paymentStatus: string;
  holdExpiresAt: string | null;
  coverImage: string;
  departDate: string | null;
  discountAmount: number;
  subtotal: number;
};

/** 결제 화면에 필요한 최소 정보만 반환합니다 (개인정보 제외). */
export const getPaymentIntent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => numberSchema.parse(data))
  .handler(async ({ data }): Promise<PaymentIntent> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const reservationNumber = data.reservationNumber;
    // 예전 형식(NB + 날짜 + 숫자 4자리) 예약번호는 추측이 쉬워 결제 정보 조회를 막습니다.
    if (isLegacyReservationNumber(reservationNumber)) {
      throw new Error("예약 정보를 찾을 수 없어요. 예약번호를 확인해 주세요.");
    }
    const { data: row } = await supabaseAdmin
      .from("reservations")
      .select(
        "reservation_number, headcount, total_price, status, payment_status, hold_expires_at, discount_amount, tour_id",
      )
      .eq("reservation_number", reservationNumber)
      .maybeSingle();

    if (!row) throw new Error("예약 정보를 찾을 수 없어요. 예약번호를 확인해 주세요.");
    if (isHoldExpired(row, Date.now()))
      throw new Error("결제 시간이 지났어요. 좌석을 다시 신청해 주세요.");

    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select("title, cover_image, depart_date")
      .eq("id", row.tour_id)
      .maybeSingle();

    return {
      reservationNumber: row.reservation_number,
      orderName: tour ? `${tour.title} ${row.headcount}명` : `재미로여행 투어 ${row.headcount}명`,
      amount: row.total_price,
      headcount: row.headcount,
      status: row.status,
      paymentStatus: row.payment_status,
      holdExpiresAt: row.hold_expires_at ?? null,
      coverImage: coverOrDefault(tour?.cover_image),
      departDate: tour?.depart_date ?? null,
      discountAmount: row.discount_amount ?? 0,
      subtotal: row.total_price + (row.discount_amount ?? 0),
    };
  });

/**
 * 토스페이먼츠 결제 승인.
 * 시크릿 키는 서버에서만 사용하며, 승인 금액은 예약의 총 금액과 서버에서 다시 대조합니다.
 */
export const confirmPayment = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => confirmSchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const reservationNumber = data.orderId;

    const { data: reservation } = await supabaseAdmin
      .from("reservations")
      .select(
        "reservation_number, total_price, status, payment_status, payment_key, hold_expires_at",
      )
      .eq("reservation_number", reservationNumber)
      .maybeSingle();

    if (!reservation) throw new Error("예약 정보를 찾을 수 없어요.");
    if (reservation.status === "cancelled" || isHoldExpired(reservation, Date.now())) {
      throw new Error(RESERVATION_ERRORS["RESERVATION_CANCELLED"] as string);
    }
    if (reservation.total_price !== data.amount) {
      throw new Error(RESERVATION_ERRORS["AMOUNT_MISMATCH"] as string);
    }

    if (reservation.payment_status === "paid") {
      // 이미 결제된 예약은 실제 결제 때 발급된 paymentKey를 아는 경우에만 정보를 돌려줍니다.
      if (!reservation.payment_key || reservation.payment_key !== data.paymentKey) {
        throw new Error(PAID_LOOKUP_ERROR);
      }
    } else {
      const { confirmTossPayment } = await import("@/lib/toss.server");
      const payment = await confirmTossPayment({
        paymentKey: data.paymentKey,
        orderId: data.orderId,
        amount: data.amount,
      });

      const { error } = await supabaseAdmin.rpc("mark_reservation_paid", {
        p_reservation_number: reservationNumber,
        p_payment_key: payment.paymentKey,
        p_order_id: payment.orderId,
        p_amount: payment.totalAmount ?? data.amount,
        p_method: payment.method ?? "",
        p_approved_at: payment.approvedAt ?? new Date().toISOString(),
      });
      if (error) throw new Error(friendly(error.message));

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

    const { data: row } = await supabaseAdmin
      .from("reservations")
      .select(RESERVATION_COLUMNS)
      .eq("reservation_number", reservationNumber)
      .maybeSingle();

    const finalRow = row as ReservationRow;
    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", finalRow.tour_id)
      .maybeSingle();

    // 예약번호와 결제만으로는 본인확인이 되지 않으므로 개인정보를 가린 정보만 돌려줍니다.
    // 결제 완료 화면: 방금 결제를 마친(paymentKey 일치) 예약에만 오픈채팅 주소를 함께 돌려줍니다.
    const { openChatUrlForReservation } = await import("@/lib/open-chat.server");
    const openChatUrl = await openChatUrlForReservation(finalRow);
    return toPayerDetail(finalRow, (tour as TourRow | null) ?? null, openChatUrl);
  });
