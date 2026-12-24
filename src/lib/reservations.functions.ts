import { isHoldExpired } from "./seat-hold";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { travelDb } from "./group-rpc";
import { createServerFn } from "@tanstack/react-start";
import { matchesReservationPhone } from "@/lib/reward-identity";
import { z } from "zod";
import {
  RESERVATION_COLUMNS,
  RESERVATION_ERRORS,
  TOUR_COLUMNS,
  friendlyReservationError as friendly,
  toDetail,
  type ReservationDetail,
  type ReservationRow,
  type TourRow,
} from "@/lib/reservation-detail";
import { fullRefund, quoteRefund } from "@/lib/refund-policy";
import { marketingConsentSchema } from "@/lib/marketing-consent";
import { requiredConsentSchema } from "@/lib/required-consent";
import { normalizeReservationNumber } from "@/lib/reservation-number";
import { ageGroupSchema, genderSchema } from "@/lib/reservation-demographics";

export type { ReservationDetail } from "@/lib/reservation-detail";

const phoneSchema = z
  .string()
  .trim()
  .min(9, { message: "연락처를 정확히 입력해 주세요." })
  .max(20, { message: "연락처가 너무 깁니다." })
  .regex(/^[0-9-]+$/, { message: "연락처는 숫자와 - 만 입력할 수 있어요." })
  // DB에는 항상 숫자만 저장·비교합니다 (하이픈 포함/미포함 입력 모두 동일하게 동작).
  .transform((value) => value.replace(/[^0-9]/g, ""));

const createSchema = z.object({
  tourId: z.string().uuid(),
  name: z
    .string()
    .trim()
    .min(1, { message: "예약자명을 입력해 주세요." })
    .max(30, { message: "예약자명은 30자 이내로 입력해 주세요." }),
  phone: phoneSchema,
  headcount: z.number().int().min(1).max(20),
  boardingPoint: z.string().trim().min(1).max(120),
  note: z.string().trim().max(300).optional().default(""),
  // 필수 동의: 둘 다 true가 아니면 예약을 만들지 않습니다 (DB 함수에서도 다시 확인).
  termsAgreed: requiredConsentSchema,
  privacyAgreed: requiredConsentSchema,
  marketingConsent: marketingConsentSchema,
  referralCode: z.string().trim().max(40).optional().default(""),
  // 모든 투어에서 필수로 받는 예약자 기본 정보
  ageGroup: ageGroupSchema,
  gender: genderSchema,
  // 예약자와 실제 탑승 대표자가 다른 경우에만 입력됩니다 (안내 문자 발송용, 본인확인에는 사용하지 않음).
  travelerName: z.string().trim().max(30).optional().default(""),
  travelerPhone: z
    .union([phoneSchema, z.literal("")])
    .optional()
    .default(""),
  // 지정석 투어에서만 사용 (자유석이면 빈 배열). 추가요금은 DB에서 계산합니다.
  seats: z.array(z.number().int().min(1).max(28)).max(20).optional().default([]),
  // 전체 인원(headcount) 중 어린이 수. 요금은 DB에서 계산합니다.
  childCount: z.number().int().min(0).max(19).optional().default(0),
});

const lookupSchema = z.object({
  reservationNumber: z.string().trim().min(4).max(40).transform(normalizeReservationNumber),
  phone: phoneSchema,
});

export const createReservation = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => createSchema.parse(data))
  .handler(async ({ data }) => book(data));

export const createGroupReservation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => createSchema.extend({ groupId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    if (data.headcount !== 1 || data.childCount || data.travelerPhone || data.travelerName)
      throw new Error("모임은 본인 한 명씩 예약해 주세요.");
    return book(data, { user: context.userId, group: data.groupId });
  });

async function book(
  data: z.infer<typeof createSchema>,
  member?: { user: string; group: string },
): Promise<ReservationDetail> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const args = {
    p_tour_id: data.tourId,
    p_name: data.name,
    p_phone: data.phone,
    p_headcount: data.headcount,
    p_boarding_point: data.boardingPoint,
    p_note: data.note ?? "",
    p_marketing_consent: data.marketingConsent,
    p_seats: data.seats ?? [],
    p_age_group: data.ageGroup,
    p_gender: data.gender,
    p_child_count: data.childCount ?? 0,
    p_terms_agreed: data.termsAgreed,
    p_privacy_agreed: data.privacyAgreed,
  };
  const { data: created, error } = member
    ? await travelDb(supabaseAdmin).rpc("create_travel_booking", {
        p_user: member.user,
        p_group: member.group,
        p_tour: data.tourId,
        p_input: args,
      })
    : await supabaseAdmin.rpc("create_reservation_with_consents", args);
  if (error?.message === "GROUP_DUPLICATE")
    throw new Error("이미 모임 예약이 있어요. 내 모임에서 확인해 주세요.");
  if (error?.message === "GROUP_DENIED" || error?.message === "CAMPAIGN_MISSING")
    throw new Error("모임 승인과 회차를 확인해 주세요.");
  if (error) throw new Error(friendly(error.message));
  const row = created as unknown as ReservationRow;

  const { data: tour } = await supabaseAdmin
    .from("tours")
    .select(TOUR_COLUMNS)
    .eq("id", row.tour_id)
    .maybeSingle();

  // 실제 탑승 대표자 연락처는 안내 문자 발송 대상 선택에만 쓰이며, 본인확인에는 사용하지 않습니다.
  const travelerPhone = (data.travelerPhone ?? "").trim();
  const travelerName = (data.travelerName ?? "").trim();
  row.traveler_phone = travelerPhone || null;
  row.traveler_name = travelerPhone && travelerName ? travelerName : null;

  // 필수 동의 시각은 DB 함수가 DB 시간으로 기록합니다. 여기서는 실제 탑승 대표자 정보만 저장합니다.
  await supabaseAdmin
    .from("reservations")
    .update({
      traveler_phone: row.traveler_phone,
      traveler_name: row.traveler_name,
    })
    .eq("reservation_number", row.reservation_number);

  // 친구 초대 링크로 들어온 예약이면 추천 기록을 남깁니다 (혜택은 결제 완료 시 발급).
  if (data.referralCode) {
    await supabaseAdmin.rpc("record_referral", {
      p_reservation_number: row.reservation_number,
      p_code: data.referralCode.toUpperCase(),
    });
  }

  return toDetail(row, (tour as TourRow | null) ?? null);
}

export const lookupReservation = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => lookupSchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: row, error } = await supabaseAdmin
      .from("reservations")
      .select(RESERVATION_COLUMNS)
      .eq("reservation_number", data.reservationNumber)
      .eq("phone", data.phone)
      .maybeSingle();

    if (error) throw new Error(friendly(error.message));
    if (!row) throw new Error(RESERVATION_ERRORS["RESERVATION_NOT_FOUND"] as string);

    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", (row as ReservationRow).tour_id)
      .maybeSingle();

    // 오픈채팅 주소는 예약번호+연락처 확인을 통과한 결제 완료 예약에만 돌려줍니다.
    const found = row as ReservationRow;
    if (isHoldExpired(row, Date.now())) {
      return toDetail(
        { ...found, status: "cancelled", payment_status: "expired" },
        (tour as TourRow | null) ?? null,
      );
    }
    const verified = matchesReservationPhone(
      { phone: found.phone, traveler_phone: found.traveler_phone ?? null },
      data.phone,
    );
    const { openChatUrlForReservation } = await import("@/lib/open-chat.server");
    const openChatUrl = verified ? await openChatUrlForReservation(row as ReservationRow) : "";

    return toDetail(row as ReservationRow, (tour as TourRow | null) ?? null, openChatUrl);
  });

export const cancelReservation = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => lookupSchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const reservationNumber = data.reservationNumber;

    const { data: existing } = await supabaseAdmin
      .from("reservations")
      .select("id, payment_status, payment_key, status, total_price, tour_id")
      .eq("reservation_number", reservationNumber)
      .eq("phone", data.phone)
      .maybeSingle();

    if (!existing) throw new Error(RESERVATION_ERRORS["RESERVATION_NOT_FOUND"] as string);

    const { data: tourRow } = await supabaseAdmin
      .from("tours")
      .select(`${TOUR_COLUMNS}, status`)
      .eq("id", existing.tour_id)
      .maybeSingle();

    const tour = (tourRow as TourRow | null) ?? null;
    const paid = existing.payment_status === "paid" && Boolean(existing.payment_key);
    // 취소 · 환불 정책에 따라 환불 금액을 서버에서 계산합니다.
    // 여행사가 취소한 회차는 날짜와 관계없이 전액 환불합니다.
    const quote =
      tourRow?.status === "cancelled"
        ? fullRefund(existing.total_price)
        : quoteRefund(existing.total_price, tour?.depart_date ?? null);

    // 결제된 예약이면 먼저 환불(부분환불 포함)하고, 성공한 뒤에 좌석을 반환합니다.
    if (paid && existing.status !== "cancelled") {
      const claim = await travelDb(supabaseAdmin).rpc("travel_begin_refund", {
        p_id: existing.id,
        p_amount: quote.amount,
        p_rate: quote.rate,
        p_reason: quote.reason,
      });
      const { beforeGroupMigration } = await import("./pre-group.server");
      if (claim.error && !(await beforeGroupMigration(supabaseAdmin, claim.error)))
        throw new Error(
          "환불 처리 여부를 확인 중입니다. 중복 취소하지 말고 예약 내역을 확인해 주세요.",
        );
    }
    if (paid && existing.status !== "cancelled" && quote.amount > 0) {
      const { cancelTossPayment } = await import("@/lib/toss.server");
      await cancelTossPayment(
        existing.payment_key as string,
        `고객 예약 취소 (${quote.label})`,
        quote.amount < existing.total_price ? quote.amount : undefined,
      );
    }

    const { data: cancelled, error } = await supabaseAdmin.rpc("cancel_reservation_with_refund", {
      p_reservation_number: reservationNumber,
      p_phone: data.phone,
      p_refund_amount: paid ? quote.amount : 0,
      p_refund_rate: paid ? quote.rate : 0,
      p_reason: quote.reason,
    });

    if (error) throw new Error(friendly(error.message));
    const row = cancelled as unknown as ReservationRow;

    // 사용했던 리워드 코드는 다시 사용할 수 있도록 되돌립니다.
    await supabaseAdmin.rpc("release_reward_code", { p_reservation_number: reservationNumber });

    return toDetail(row, tour);
  });
