import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import {
  paymentSettingsSchema,
  type AdminReservation,
  type AdminReservationFilter,
  type PaymentSettings,
} from "@/lib/bank-transfer";
import { friendlyReservationError as friendly } from "@/lib/reservation-detail";
import { normalizeReservationNumber } from "@/lib/reservation-number";

const numberInput = z.object({
  reservationNumber: z.string().trim().min(4).max(40).transform(normalizeReservationNumber),
});
const db = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

const LIST_COLUMNS =
  "reservation_number, customer_name, phone, headcount, total_price, status, payment_status, payment_method, created_at, hold_expires_at, depositor_name, deposit_reported_at, refund_amount, refund_rate, refund_transfer, cancel_reason, tours!inner(title, depart_date)";
/** 입금했다고 알린 뒤 기한이 지난 예약은 돈이 들어와 있을 수 있어 이 기간 동안 함께 보여줍니다. */
const LATE_DEPOSIT_DAYS = 14;

export type AdminReservationList = {
  rows: AdminReservation[];
  counts: { deposit: number; refund: number };
};

/** 예약 목록: 입금 확인, 환불 송금, 결제 완료, 취소, 전체 (예약번호·이름·연락처 검색) */
export const listReservationsForAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    z
      .object({
        filter: z.enum(["deposit", "refund", "paid", "cancelled", "all"]),
        query: z.string().trim().max(40).default(""),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminReservationList> => {
    const admin = await db();
    await admin.rpc("expire_unpaid_reservations");
    const since = new Date(Date.now() - LATE_DEPOSIT_DAYS * 86_400_000).toISOString();

    const select = (filter: AdminReservationFilter, count = false) => {
      const q = admin
        .from("reservations")
        .select(LIST_COLUMNS, count ? { count: "exact", head: true } : undefined);
      if (filter === "deposit")
        return q
          .eq("payment_method", "bank_transfer")
          .or(`status.eq.pending,and(payment_status.eq.expired,deposit_reported_at.gte.${since})`);
      if (filter === "refund") return q.eq("refund_transfer", "needed");
      if (filter === "paid") return q.eq("payment_status", "paid").neq("status", "cancelled");
      if (filter === "cancelled") return q.eq("status", "cancelled");
      return q;
    };

    let list = select(data.filter);
    // PostgREST 조건식에 쓰이는 기호를 빼고 검색합니다.
    const word = data.query.replace(/[^0-9A-Za-z가-힣]/g, "");
    if (word) {
      const digits = /^\d+$/.test(word);
      list = digits
        ? list.or(`phone.ilike.*${word}*,reservation_number.ilike.*${word}*`)
        : list.or(
            `reservation_number.ilike.*${word}*,customer_name.ilike.*${word}*,depositor_name.ilike.*${word}*`,
          );
    }
    const [rows, deposit, refund] = await Promise.all([
      list.order("created_at", { ascending: false }).limit(100),
      select("deposit", true),
      select("refund", true),
    ]);
    if (rows.error || deposit.error || refund.error)
      throw new Error("예약 목록을 읽지 못했어요. 잠시 후 다시 시도해 주세요.");

    return {
      counts: { deposit: deposit.count ?? 0, refund: refund.count ?? 0 },
      rows: (rows.data ?? []).map((r) => ({
        reservationNumber: r.reservation_number,
        tourTitle: r.tours.title,
        departDate: r.tours.depart_date,
        customerName: r.customer_name,
        phone: r.phone,
        headcount: r.headcount,
        totalPrice: r.total_price,
        status: r.status,
        paymentStatus: r.payment_status,
        paymentMethod: r.payment_method,
        createdAt: r.created_at,
        holdExpiresAt: r.hold_expires_at,
        depositorName: r.depositor_name,
        depositReportedAt: r.deposit_reported_at,
        refundAmount: r.refund_amount,
        refundRate: r.refund_rate,
        refundTransfer: r.refund_transfer,
        cancelReason: r.cancel_reason,
      })),
    };
  });

/** 통장에서 입금을 확인한 예약을 결제 완료로 확정합니다. */
export const confirmDepositByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    numberInput.extend({ amount: z.number().int().min(0) }).parse(data),
  )
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const admin = await db();
    const { error } = await admin.rpc("confirm_bank_deposit", {
      p_reservation_number: data.reservationNumber,
      p_amount: data.amount,
      p_admin: context.adminEmail,
    });
    if (error) throw new Error(friendly(error.message));
    // 예약은 이미 확정됐으므로 혜택 처리 실패가 확정을 되돌린 것처럼 보이지 않게 합니다.
    try {
      const { afterReservationPaid } = await import("@/lib/payment-complete.server");
      await afterReservationPaid(admin, data.reservationNumber);
    } catch (e) {
      console.error("after deposit confirmation", data.reservationNumber, e);
    }
    return { ok: true };
  });

/** 예약 한 건 취소. 환불 규정대로 또는 전액 환불을 고릅니다. */
export const cancelReservationByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    numberInput.extend({ refund: z.enum(["policy", "full"]) }).parse(data),
  )
  .handler(async ({ data, context }): Promise<{ refundAmount: number; transfer: boolean }> => {
    const admin = await db();
    const { cancelOneReservation, CANCEL_COLUMNS } =
      await import("@/lib/reservation-cancel.server");
    const { fullRefund, quoteRefund } = await import("@/lib/refund-policy");
    const { cancelTossPayment } = await import("@/lib/toss.server");
    const { data: found, error } = await admin
      .from("reservations")
      .select(`${CANCEL_COLUMNS}, tours!inner(depart_date)`)
      .eq("reservation_number", data.reservationNumber)
      .maybeSingle();
    if (error || !found) throw new Error("예약을 찾을 수 없어요.");
    if (found.status === "cancelled") throw new Error("이미 취소된 예약이에요.");

    const quote =
      data.refund === "full"
        ? fullRefund(found.total_price)
        : quoteRefund(found.total_price, found.tours.depart_date);
    const reason =
      data.refund === "full" ? "관리자 취소 (전액 환불)" : `관리자 취소 (${quote.reason})`;
    const { refunded } = await cancelOneReservation(
      admin,
      cancelTossPayment,
      found,
      { ...quote, reason },
      reason,
    );
    await admin.rpc("release_reward_code", { p_reservation_number: found.reservation_number });
    const log = await admin.from("admin_action_logs").insert({
      admin_email: context.adminEmail,
      action: "reservation_cancelled",
      reservation_number: found.reservation_number,
      detail: { reason, amount: refunded },
    });
    if (log.error) console.error("admin log", log.error.message);
    return {
      refundAmount: refunded,
      transfer: refunded > 0 && found.payment_method === "bank_transfer",
    };
  });

/** 계좌이체 환불금을 실제로 보낸 뒤 송금 완료로 표시합니다. */
export const completeRefundByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => numberInput.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const { error } = await (
      await db()
    ).rpc("complete_bank_refund", {
      p_reservation_number: data.reservationNumber,
      p_admin: context.adminEmail,
    });
    if (error) throw new Error(friendly(error.message));
    return { ok: true };
  });

export const getPaymentSettings = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async (): Promise<PaymentSettings> => {
    const { readPaymentSettings } = await import("@/lib/payment-settings.server");
    return readPaymentSettings(await db());
  });

/** 새 예약에 적용할 결제 방식과 입금 계좌. 이미 접수된 예약의 결제 방식은 바뀌지 않습니다. */
export const savePaymentSettings = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => paymentSettingsSchema.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    const admin = await db();
    const { error } = await admin
      .from("payment_settings")
      .update({
        mode: data.mode,
        bank_name: data.bankName,
        account_number: data.accountNumber,
        account_holder: data.accountHolder,
        updated_at: new Date().toISOString(),
      })
      .eq("id", true);
    if (error) throw new Error("결제 설정을 저장하지 못했어요.");
    const log = await admin.from("admin_action_logs").insert({
      admin_email: context.adminEmail,
      action: "payment_settings",
      detail: data,
    });
    if (log.error) console.error("admin log", log.error.message);
    return { ok: true };
  });
