import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { REWARD_CONFIG, friendlyRewardError } from "@/lib/reward-config";
import { maskRewardName, parseRewardIdentity } from "@/lib/reward-identity";
import {
  RESERVATION_COLUMNS,
  TOUR_COLUMNS,
  toDetail,
  type ReservationDetail,
  type ReservationRow,
  type TourRow,
} from "@/lib/reservation-detail";

export type RewardCode = {
  code: string;
  kind: string;
  discountPercent: number;
  discountWon: number;
  issuedAt: string;
  expiresAt: string;
  usedAt: string | null;
  usedReservationNumber: string | null;
  sourceReservationNumber: string;
  sourceTourTitle: string;
  customerName: string;
  phone: string;
  expired: boolean;
};

export type MyRewardCode = Omit<RewardCode, "phone">;

/** "5,000원 할인" 또는 "10% 할인" */
export function rewardDiscountLabel(reward: Pick<RewardCode, "discountPercent" | "discountWon">) {
  return reward.discountWon > 0
    ? `${reward.discountWon.toLocaleString("ko-KR")}원 할인`
    : `${reward.discountPercent}% 할인`;
}


const applySchema = z.object({
  reservationNumber: z.string().trim().min(4).max(30),
  code: z.string().trim().min(4).max(40),
});

type RewardRow = {
  code: string;
  kind?: string | null;
  discount_percent: number;
  discount_won?: number | null;
  issued_at: string;
  expires_at: string;
  used_at: string | null;
  used_reservation_number: string | null;
  source_reservation_number: string;
  customer_name: string;
  phone: string;
  tours: { title: string } | null;
};

const REWARD_SELECT =
  "code, kind, discount_percent, discount_won, issued_at, expires_at, used_at, used_reservation_number, source_reservation_number, customer_name, phone, tours ( title )";

export function toRewardCode(row: RewardRow): RewardCode {
  return {
    code: row.code,
    kind: row.kind ?? "again",
    discountPercent: row.discount_percent,
    discountWon: row.discount_won ?? 0,
    issuedAt: row.issued_at,
    expiresAt: row.expires_at,
    usedAt: row.used_at,
    usedReservationNumber: row.used_reservation_number,
    sourceReservationNumber: row.source_reservation_number,
    sourceTourTitle: row.tours?.title ?? "",
    customerName: row.customer_name,
    phone: row.phone,
    expired: new Date(row.expires_at).getTime() < Date.now(),
  };
}


/** 종료된 투어 참여자에게 아직 발급되지 않은 리워드 코드를 발급합니다. */
export async function issueRewardCodes() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // 크론이 놓쳤더라도 지난 투어를 먼저 종료 처리한 뒤 코드를 발급합니다.
  await supabaseAdmin.rpc("finish_past_tours");
  await supabaseAdmin.rpc("issue_reward_codes", {
    p_percent: REWARD_CONFIG.discountPercent,
    p_valid_days: REWARD_CONFIG.validDays,
  });
}

/** 예약번호와 연락처를 확인한 뒤, 그 예약으로 받은 혜택만 반환합니다. */
export const listMyRewardCodes = createServerFn({ method: "POST" })
  .inputValidator(parseRewardIdentity)
  .handler(async ({ data }): Promise<MyRewardCode[]> => {
    const { verifyRewardIdentity } = await import("@/lib/reward-identity.server");
    await verifyRewardIdentity(data, { requirePaid: true });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // 조회는 읽기만 합니다. 발급은 결제 승인 시점과 매일 실행되는 종료 처리 작업이 맡습니다.

    // 혜택의 주인은 전화번호가 아니라 결제 완료된 예약입니다. 같은 번호를 적은 다른 예약으로는 볼 수 없습니다.
    const { data: rows, error } = await supabaseAdmin
      .from("reward_codes")
      .select(REWARD_SELECT)
      .eq("owner_reservation_number", data.reservationNumber)
      .order("issued_at", { ascending: false });
    if (error) throw new Error("혜택을 불러오지 못했어요.");

    return ((rows ?? []) as unknown as RewardRow[])
      .map((row) => {
        const { phone: _phone, ...reward } = toRewardCode(row);
        return { ...reward, customerName: maskRewardName(reward.customerName) };
      });
  });

/** 예약에 리워드 코드를 적용해 결제 금액을 할인합니다. */
export const applyRewardCode = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => applySchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin.rpc("apply_reward_code", {
      p_reservation_number: data.reservationNumber.toUpperCase(),
      p_code: data.code.toUpperCase(),
    });
    if (error) throw new Error(friendlyRewardError(error.message));

    const { data: row } = await supabaseAdmin
      .from("reservations")
      .select(RESERVATION_COLUMNS)
      .eq("reservation_number", data.reservationNumber.toUpperCase())
      .maybeSingle();

    const finalRow = row as unknown as ReservationRow;
    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", finalRow.tour_id)
      .maybeSingle();

    return toDetail(finalRow, (tour as unknown as TourRow | null) ?? null);
  });
