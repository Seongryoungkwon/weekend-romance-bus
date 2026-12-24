import { travelDb } from "./group-rpc";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { fullRefund } from "@/lib/refund-policy";
import { getNotifyPhone } from "@/lib/notify-phone";
import { seatCountForLayout } from "@/lib/seat-map";

/** 관리자 함수 입력 기본형 — 권한은 requireAdmin 미들웨어가 확인합니다. */
const adminInput = z.object({});
const cancelTourSchema = adminInput.extend({ tourId: z.string().uuid() });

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

/** 예약 인원이 최소출발인원 미만인 투어 목록 */
export const listUnderMinimumTours = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<UnderMinimumTour[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("expire_unpaid_reservations");

    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select(
        "id, title, region, depart_date, price, total_seats, remaining_seats, min_departure_count, status",
      )
      .in("status", ["open", "closed"])
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);

    const { operationalInventory } = await import("./pre-group.server");
    const totals = await operationalInventory(
      supabaseAdmin,
      (tours ?? []).map((t) => t.id),
    );
    return (tours ?? [])
      .map((t) => ({
        id: t.id,
        title: t.title,
        region: t.region,
        departDate: t.depart_date,
        price: t.price,
        totalSeats: t.total_seats,
        remainingSeats: totals.get(t.id)?.available ?? t.remaining_seats,
        reservedCount: totals.get(t.id)?.paid ?? 0,
        minDepartureCount: t.min_departure_count,
        status: t.status,
        paidReservations: totals.get(t.id)?.paid ?? 0,
      }))
      .filter((t) => t.reservedCount < t.minDepartureCount && !totals.get(t.id)?.approved);
  });

/** 최소출발인원 미달 투어 취소 — 정책 예외로 결제 건 전액 환불 */
export const cancelTourByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => cancelTourSchema.parse(data))
  .handler(async ({ data }): Promise<{ cancelled: number; refunded: number }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { operationalInventory, beforeGroupMigration } = await import("./pre-group.server");
    const [stats, selected] = await Promise.all([
      operationalInventory(supabaseAdmin, [data.tourId]),
      supabaseAdmin
        .from("tours")
        .select("status, min_departure_count")
        .eq("id", data.tourId)
        .maybeSingle(),
    ]);
    const live = stats.get(data.tourId);
    if (
      !selected.data ||
      !live ||
      !["open", "closed"].includes(selected.data.status) ||
      live.paid >= selected.data.min_departure_count ||
      live.approved
    )
      throw new Error("최소 인원과 출발 승인을 다시 확인해 주세요. 현재 미달 취소할 수 없어요.");

    const { data: reservations, error } = await supabaseAdmin
      .from("reservations")
      .select("id, reservation_number, phone, total_price, payment_status, payment_key, status")
      .eq("tour_id", data.tourId)
      .neq("status", "cancelled");
    if (error) throw new Error(error.message);

    let refunded = 0;
    for (const r of reservations ?? []) {
      const quote = fullRefund(r.total_price);
      if (r.payment_status === "paid" && r.payment_key) {
        const claim = await travelDb(supabaseAdmin).rpc("travel_begin_refund", {
          p_id: r.id,
          p_amount: quote.amount,
          p_rate: 100,
          p_reason: quote.reason,
        });
        if (claim.error && !(await beforeGroupMigration(supabaseAdmin, claim.error)))
          throw new Error("미처리 환불 내역을 먼저 확인해 주세요.");
        const { cancelTossPayment } = await import("@/lib/toss.server");
        await cancelTossPayment(r.payment_key, "최소출발인원 미달로 투어 취소 (전액 환불)");
        refunded += quote.amount;
      }
      const result = await supabaseAdmin.rpc("cancel_reservation_with_refund", {
        p_reservation_number: r.reservation_number,
        p_phone: r.phone,
        p_refund_amount: r.payment_status === "paid" ? quote.amount : 0,
        p_refund_rate: r.payment_status === "paid" ? 100 : 0,
        p_reason: quote.reason,
      });
      if (result.error) throw new Error("환불 반영을 확인해 주세요. 처리를 중단했습니다.");
    }

    const cancelled = await supabaseAdmin
      .from("tours")
      .update({ status: "cancelled" })
      .eq("id", data.tourId);
    if (cancelled.error) throw new Error("회차 취소 상태를 확인해 주세요.");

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
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminTourChat[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, region, depart_date, status")
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    const { data: links, error: linkError } = await supabaseAdmin.from("tour_chat_links").select("tour_id, url");
    if (linkError) throw new Error(linkError.message);
    const urlByTour = new Map((links ?? []).map((l) => [l.tour_id, l.url]));
    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      region: t.region,
      departDate: t.depart_date,
      status: t.status,
      openChatUrl: urlByTour.get(t.id) ?? "",
    }));
  });

/** 투어별 카카오톡 오픈채팅 링크 등록 · 수정 */
export const updateTourOpenChat = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    adminInput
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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // 오픈채팅 주소는 공개 투어 정보가 아니라 서버 전용 표(tour_chat_links)에만 저장합니다.
    const { error } = data.openChatUrl
      ? await supabaseAdmin
          .from("tour_chat_links")
          .upsert({ tour_id: data.tourId, url: data.openChatUrl, updated_at: new Date().toISOString() })
      : await supabaseAdmin.from("tour_chat_links").delete().eq("tour_id", data.tourId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** 발급된 재참여 리워드 코드 목록 */
export const listRewardCodesForAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }) => {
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

export type AdminTourSpecial = {
  id: string;
  title: string;
  departDate: string;
  price: number;
  isSpecial: boolean;
  listPrice: number;
  limitCount: number | null;
  endsAt: string | null;
};

/** 오픈특가 설정용 투어 목록 */
export const listToursForSpecial = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminTourSpecial[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, price, is_special, list_price, special_limit_count, special_ends_at")
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      price: t.price,
      isSpecial: Boolean(t.is_special),
      listPrice: t.list_price ?? 0,
      limitCount: t.special_limit_count ?? null,
      endsAt: t.special_ends_at ?? null,
    }));
  });

/** 투어별 오픈특가 켜기 · 끄기와 숫자 설정 */
export const updateTourSpecial = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    adminInput
      .extend({
        tourId: z.string().uuid(),
        isSpecial: z.boolean(),
        listPrice: z.number().int().min(0).max(100000000),
        limitCount: z.number().int().min(1).max(1000).nullable(),
        endsAt: z.string().trim().max(40),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let endsAt: string | null = null;
    if (data.endsAt) {
      const parsed = new Date(data.endsAt);
      if (Number.isNaN(parsed.getTime())) throw new Error("특가 마감일시 형식을 확인해 주세요.");
      endsAt = parsed.toISOString();
    }

    const { error } = await supabaseAdmin
      .from("tours")
      .update({
        is_special: data.isSpecial,
        list_price: data.listPrice,
        special_limit_count: data.limitCount,
        special_ends_at: endsAt,
      })
      .eq("id", data.tourId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type AdminReferral = {
  referrerPhone: string;
  referrerCode: string;
  inviteeName: string;
  inviteePhone: string;
  inviteeReservationNumber: string;
  createdAt: string;
  rewardedAt: string | null;
};

/** 친구 초대 현황 */
export const listReferralsForAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminReferral[]> => {
    const { issueInviteRewards } = await import("@/lib/referrals.functions");
    await issueInviteRewards();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("referrals")
      .select(
        "referrer_phone, referrer_code, invitee_name, invitee_phone, invitee_reservation_number, created_at, rewarded_at",
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r) => ({
      referrerPhone: r.referrer_phone,
      referrerCode: r.referrer_code,
      inviteeName: r.invitee_name ?? "",
      inviteePhone: r.invitee_phone,
      inviteeReservationNumber: r.invitee_reservation_number,
      createdAt: r.created_at,
      rewardedAt: r.rewarded_at ?? null,
    }));
  });

export type AdminSocialTour = {
  id: string;
  title: string;
  departDate: string;
  status: string;
  isSocial: boolean;
};

/** 소셜/혼행 전용 회차 설정용 투어 목록 */
export const listToursForSocial = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminSocialTour[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, status, is_social")
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      status: t.status,
      isSocial: Boolean(t.is_social),
    }));
  });

/** 투어별 소셜투어 켜기 · 끄기 */
export const updateTourSocial = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    adminInput.extend({ tourId: z.string().uuid(), isSocial: z.boolean() }).parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("tours").update({ is_social: data.isSocial }).eq("id", data.tourId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type AdminSocialReservation = {
  marketingConsent: boolean;
  tourTitle: string;
  reservationNumber: string;
  customerName: string;
  travelerName: string;
  travelerPhone: string;
  headcount: number;
  ageGroup: string;
  gender: string;
  status: string;
  paymentStatus: string;
};

/** 운영용 — 소셜투어 예약자의 나이대 · 성별 (관리자 화면 전용, 공개 페이지에는 노출되지 않음) */
export const listSocialReservations = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminSocialReservation[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: socialTours, error: tourError } = await supabaseAdmin
      .from("tours")
      .select("id, title")
      .eq("is_social", true);
    if (tourError) throw new Error(tourError.message);
    const ids = (socialTours ?? []).map((t) => t.id);
    if (ids.length === 0) return [];
    const titleById = new Map((socialTours ?? []).map((t) => [t.id, t.title]));

    const { data: rows, error } = await supabaseAdmin
      .from("reservations")
      .select(
        "tour_id, reservation_number, customer_name, traveler_name, traveler_phone, headcount, age_group, gender, status, payment_status, marketing_consent",
      )
      .in("tour_id", ids)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (rows ?? []).map((r) => ({
      tourTitle: titleById.get(r.tour_id) ?? "",
      marketingConsent: r.marketing_consent,
      reservationNumber: r.reservation_number,
      customerName: r.customer_name,
      travelerName: r.traveler_name ?? "",
      travelerPhone: r.traveler_phone ?? "",
      headcount: r.headcount,
      ageGroup: r.age_group ?? "",
      gender: r.gender ?? "",
      status: r.status,
      paymentStatus: r.payment_status,
    }));
  });

export type AdminBoardingPoint = { place: string; address: string; departTime: string; photoUrl: string; findTip: string };

export type AdminTourBoarding = {
  id: string;
  title: string;
  departDate: string;
  meetingPlace: string;
  meetingTime: string;
  points: AdminBoardingPoint[];
};

/** 투어별 승차지점 목록 (관리자 편집용) */
export const listToursForBoarding = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminTourBoarding[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, meeting_place, meeting_time")
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);

    const { data: points, error: pointError } = await supabaseAdmin
      .from("tour_boarding_points")
      .select("tour_id, sort_order, place, address, depart_time, photo_url, find_tip")
      .order("sort_order", { ascending: true });
    if (pointError) throw new Error(pointError.message);

    const byTour = new Map<string, AdminBoardingPoint[]>();
    for (const p of points ?? []) {
      const list = byTour.get(p.tour_id) ?? [];
      list.push({ place: p.place, address: p.address ?? "", departTime: p.depart_time ?? "", photoUrl: p.photo_url ?? "", findTip: p.find_tip ?? "" });
      byTour.set(p.tour_id, list);
    }

    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      meetingPlace: t.meeting_place,
      meetingTime: t.meeting_time ?? "",
      points: byTour.get(t.id) ?? [],
    }));
  });

/** 투어의 승차지점 전체 저장 (추가 · 삭제 · 순서변경을 한 번에 반영) */
export const saveBoardingPoints = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    adminInput
      .extend({
        tourId: z.string().uuid(),
        points: z
          .array(
            z.object({
              place: z.string().trim().min(1).max(100),
              address: z.string().trim().max(200),
              departTime: z.string().trim().max(10),
              photoUrl: z.union([z.literal(""), z.string().trim().url().max(500).refine((u) => u.startsWith("https://"), "사진 주소는 https로 시작해야 해요.")]).default(""),
              findTip: z.string().trim().max(200).default(""),
            }),
          )
          .max(20),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await supabaseAdmin.from("tour_boarding_points").delete().eq("tour_id", data.tourId);
    if (data.points.length > 0) {
      const { error } = await supabaseAdmin.from("tour_boarding_points").insert(
        data.points.map((p, i) => ({
          tour_id: data.tourId,
          sort_order: i,
          place: p.place,
          address: p.address,
          depart_time: p.departTime,
          photo_url: p.photoUrl,
          find_tip: p.findTip,
        })),
      );
      if (error) throw new Error(error.message);
    }

    // 첫 승차지점을 투어의 대표 집합 정보로 유지합니다.
    const first = data.points[0];
    if (first) {
      await supabaseAdmin
        .from("tours")
        .update({ meeting_place: first.place, meeting_time: first.departTime })
        .eq("id", data.tourId);
    }
    return { ok: true };
  });

export type TomorrowReservation = {
  marketingConsent: boolean;
  reservationNumber: string;
  customerName: string;
  phone: string;
  travelerName: string;
  travelerPhone: string;
  notifyPhone: string;
  headcount: number;
  boardingPoint: string;
  paymentStatus: string;
};
export type TomorrowTour = {
  id: string;
  title: string;
  departDate: string;
  meetingPlace: string;
  meetingTime: string;
  reservations: TomorrowReservation[];
};

/** 내일(D-1) 출발 투어와 예약자 연락처 — 이용안내 문자 수동 발송용 */
export const listTomorrowTours = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<TomorrowTour[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 한국시간 기준 내일 날짜
    const kst = new Date(Date.now() + 9 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000);
    const tomorrow = kst.toISOString().slice(0, 10);

    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, meeting_place, meeting_time")
      .eq("depart_date", tomorrow)
      .neq("status", "cancelled");
    if (error) throw new Error(error.message);
    const ids = (tours ?? []).map((t) => t.id);
    if (ids.length === 0) return [];

    const { data: rows, error: resError } = await supabaseAdmin
      .from("reservations")
      .select(
        "tour_id, reservation_number, customer_name, phone, traveler_name, traveler_phone, headcount, boarding_point, payment_status, status, marketing_consent",
      )
      .in("tour_id", ids)
      .neq("status", "cancelled")
      .order("created_at", { ascending: true });
    if (resError) throw new Error(resError.message);

    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      meetingPlace: t.meeting_place,
      meetingTime: t.meeting_time ?? "",
      reservations: (rows ?? [])
        .filter((r) => r.tour_id === t.id)
        .map((r) => ({
          reservationNumber: r.reservation_number,
          customerName: r.customer_name,
          phone: r.phone,
          travelerName: r.traveler_name ?? "",
          travelerPhone: r.traveler_phone ?? "",
          notifyPhone: getNotifyPhone(r),
          marketingConsent: r.marketing_consent,
          headcount: r.headcount,
          boardingPoint: r.boarding_point,
          paymentStatus: r.payment_status,
        })),
    }));
  });

export type AdminWaitlistEntry = { name: string; phone: string; createdAt: string };
export type AdminWaitlistTour = {
  id: string;
  title: string;
  departDate: string;
  remainingSeats: number;
  status: string;
  entries: AdminWaitlistEntry[];
};

/** 빈자리 알림 대기자 목록 — 투어별 (수동 연락용) */
export const listWaitlistForAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminWaitlistTour[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows, error } = await supabaseAdmin
      .from("waitlist_notifications")
      .select("tour_id, name, phone, created_at")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    const ids = [...new Set((rows ?? []).map((r) => r.tour_id))];
    if (ids.length === 0) return [];

    const { data: tours, error: tourError } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, remaining_seats, status")
      .in("id", ids)
      .order("depart_date", { ascending: true });
    if (tourError) throw new Error(tourError.message);

    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      remainingSeats: t.remaining_seats,
      status: t.status,
      entries: (rows ?? [])
        .filter((r) => r.tour_id === t.id)
        .map((r) => ({ name: r.name ?? "", phone: r.phone, createdAt: r.created_at })),
    }));
  });

const createToursSchema = adminInput.extend({
  title: z.string().trim().min(1).max(100),
  theme: z.string().trim().min(1).max(30),
  region: z.string().trim().min(1).max(50),
  summary: z.string().trim().max(200),
  price: z.number().int().positive().max(10_000_000),
  totalSeats: z.number().int().min(1).max(100),
  minDepartureCount: z.number().int().min(0).max(100),
  seatLayout: z.enum(["free", "premium28", "premium28_21"]),
  seatSurchargeFront: z.number().int().min(0).max(100000),
  seatSurchargeSingle: z.number().int().min(0).max(100000),
  seatDiscountRear: z.number().int().min(0).max(100000).optional().default(0),
  childPrice: z.number().int().min(1).max(10_000_000).nullable().optional().default(null),
  dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1).max(30),
  points: z
    .array(
      z.object({
        place: z.string().trim().max(100),
        address: z.string().trim().max(200),
        departTime: z.string().trim().max(10),
      }),
    )
    .min(1)
    .max(20),
});

/** 관리자 투어 등록 (회차 수만큼 투어 행 생성) */
export const createToursByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => createToursSchema.parse(data))
  .handler(async ({ data }): Promise<{ id: string; departDate: string }[]> => {
    const { validateNewTour } = await import("@/lib/tour-create");
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
    const points = data.points.filter((p) => p.place);
    const totalSeats = seatCountForLayout(data.seatLayout, data.totalSeats);
    const errors = validateNewTour(
      { ...data, totalSeats, boardingPlaces: points.map((p) => p.place) },
      today,
    );
    if (errors.length) throw new Error(errors[0]);
    if ((data.seatDiscountRear ?? 0) >= Math.min(data.price, data.childPrice ?? data.price)) throw new Error("맨 뒷줄 할인금은 투어 요금보다 작아야 해요.");
    if (data.childPrice != null && data.childPrice > data.price) throw new Error("어린이 요금은 성인 요금 이하로 입력해 주세요.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const first = points[0]!;
    const rows = [...data.dates].sort().map((d) => ({
      title: data.title,
      theme: data.theme,
      region: data.region,
      summary: data.summary,
      depart_date: d,
      meeting_place: first.place,
      meeting_time: first.departTime,
      meeting_points: points.map((p) => p.place),
      price: data.price,
      total_seats: totalSeats,
      remaining_seats: totalSeats,
      min_departure_count: data.minDepartureCount,
      seat_layout: data.seatLayout,
      seat_surcharge_front: data.seatSurchargeFront,
      seat_surcharge_single: data.seatSurchargeSingle,
      seat_discount_rear: data.seatDiscountRear ?? 0,
      child_price: data.childPrice ?? null,
    }));
    const { data: created, error } = await supabaseAdmin.from("tours").insert(rows).select("id, depart_date");
    if (error || !created) throw new Error(error?.message ?? "투어를 저장하지 못했어요.");

    const pointRows = created.flatMap((t) =>
      points.map((p, i) => ({ tour_id: t.id, sort_order: i, place: p.place, address: p.address, depart_time: p.departTime })),
    );
    const { error: pointError } = await supabaseAdmin.from("tour_boarding_points").insert(pointRows);
    if (pointError) {
      await supabaseAdmin.from("tours").delete().in("id", created.map((t) => t.id));
      throw new Error("탑승지를 저장하지 못해 등록을 취소했어요.");
    }
    return created.map((t) => ({ id: t.id, departDate: t.depart_date }));
  });

export type AdminEditableTour = {
  id: string;
  title: string;
  departDate: string;
  price: number;
  totalSeats: number;
  remainingSeats: number;
  minDepartureCount: number;
  status: string;
  walkingLevel?: string;
  walkingDistance?: string;
  walkingNote?: string;
};

/** 수정 가능한 투어 목록 (취소·종료 제외) */
export const listToursForEdit = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) => adminInput.parse(data))
  .handler(async ({ data }): Promise<AdminEditableTour[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, price, total_seats, remaining_seats, min_departure_count, status, walking_level, walking_distance, walking_note")
      .in("status", ["open", "closed"])
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (rows ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      price: t.price,
      totalSeats: t.total_seats,
      remainingSeats: t.remaining_seats,
      minDepartureCount: t.min_departure_count,
      status: t.status,
      walkingLevel: t.walking_level,
      walkingDistance: t.walking_distance,
      walkingNote: t.walking_note,
    }));
  });

/** 투어 핵심 정보 수정 · 조기 마감 / 재오픈 */
export const updateTourByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    adminInput
      .extend({
        tourId: z.string().uuid(),
        title: z.string().trim().min(1).max(100),
        price: z.number().int(),
        totalSeats: z.number().int(),
        departDate: z.string(),
        minDepartureCount: z.number().int(),
        status: z.enum(["open", "closed"]),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<AdminEditableTour> => {
    const { validateTourEdit, bookedSeats } = await import("@/lib/tour-edit");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cur, error: curErr } = await supabaseAdmin
      .from("tours").select("total_seats, remaining_seats").eq("id", data.tourId).single();
    if (curErr || !cur) throw new Error("투어를 찾을 수 없어요.");
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
    const errors = validateTourEdit(data, bookedSeats(cur.total_seats, cur.remaining_seats), today);
    if (errors.length) throw new Error(errors[0]);
    const { data: t, error } = await supabaseAdmin.rpc("admin_update_tour", {
      p_tour_id: data.tourId,
      p_title: data.title,
      p_price: data.price,
      p_total_seats: data.totalSeats,
      p_depart_date: data.departDate,
      p_min_departure_count: data.minDepartureCount,
      p_status: data.status,
    });
    if (error || !t) {
      const msg = error?.message ?? "";
      if (msg.includes("SEATS_BELOW_BOOKED")) throw new Error("방금 예약이 들어와 좌석수를 그만큼 줄일 수 없어요. 새로고침해 주세요.");
      if (msg.includes("TOUR_LOCKED")) throw new Error("취소·종료된 투어는 수정할 수 없어요.");
      throw new Error("투어를 저장하지 못했어요.");
    }
    return {
      id: t.id, title: t.title, departDate: t.depart_date, price: t.price,
      totalSeats: t.total_seats, remainingSeats: t.remaining_seats,
      minDepartureCount: t.min_departure_count, status: t.status,
    };
  });

/** 체력 부담 안내(걷기 정도·거리·메모) 저장 */
export const saveWalkingInfoByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((data: unknown) =>
    adminInput
      .extend({
        tourId: z.string().uuid(),
        walkingLevel: z.enum(["", "easy", "moderate", "active"]),
        walkingDistance: z.string().trim().max(40),
        walkingNote: z.string().trim().max(200),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("tours")
      .update({ walking_level: data.walkingLevel, walking_distance: data.walkingDistance, walking_note: data.walkingNote })
      .eq("id", data.tourId);
    if (error) throw new Error("체력 부담 안내를 저장하지 못했어요.");
    return { ok: true };
  });
