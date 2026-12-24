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
import { accountOf, depositorSchema, type BankAccount } from "@/lib/bank-transfer";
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
  /** 계좌이체 예약에만 값이 있습니다. */
  bank: (BankAccount & { reported: boolean }) | null;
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
        "reservation_number, headcount, total_price, status, payment_status, hold_expires_at, discount_amount, tour_id, payment_method, deposit_reported_at",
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

    const { readPaymentSettings } = await import("@/lib/payment-settings.server");
    const bank =
      row.payment_method === "bank_transfer"
        ? {
            ...accountOf(await readPaymentSettings(supabaseAdmin)),
            reported: Boolean(row.deposit_reported_at),
          }
        : null;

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
      bank,
    };
  });

/** 고객의 "입금했어요" 알림. 예약은 확정하지 않고 관리자 확인 목록에 올립니다. */
export const reportBankDeposit = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    numberSchema.extend({ depositor: depositorSchema }).parse(data),
  )
  .handler(async ({ data }): Promise<{ holdExpiresAt: string }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: until, error } = await supabaseAdmin.rpc("report_bank_deposit", {
      p_reservation_number: data.reservationNumber,
      p_depositor: data.depositor,
    });
    if (error) throw new Error(friendly(error.message));
    return { holdExpiresAt: until };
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
        "reservation_number, total_price, status, payment_status, payment_key, payment_method, hold_expires_at",
      )
      .eq("reservation_number", reservationNumber)
      .maybeSingle();

    if (!reservation) throw new Error("예약 정보를 찾을 수 없어요.");
    // 계좌이체 예약은 관리자의 입금 확인으로만 확정합니다.
    if (reservation.payment_method !== "toss") throw new Error(PAID_LOOKUP_ERROR);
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

      const { afterReservationPaid } = await import("@/lib/payment-complete.server");
      await afterReservationPaid(supabaseAdmin, reservationNumber);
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
