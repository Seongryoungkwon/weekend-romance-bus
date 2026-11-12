import { createServerFn } from "@tanstack/react-start";
import { parseRewardIdentity, maskRewardName } from "@/lib/reward-identity";
import { REVIEW_ERRORS, koreaToday, reviewContentSchema, reviewEligibility } from "@/lib/reviews";

export type SubmitReviewResult = {
  rewardCode: string | null;
  rewardExpiresAt: string | null;
  discountPercent: number | null;
};

function parseInput(input: unknown) {
  const identity = parseRewardIdentity(input);
  const body = reviewContentSchema.safeParse(input);
  if (!body.success) throw new Error(body.error.issues[0]?.message ?? "후기 내용을 확인해 주세요.");
  return { ...identity, ...body.data };
}

/** 예약번호+연락처 확인 후 다녀온 투어의 후기를 저장하고, 재참여 할인코드를 바로 돌려줍니다. */
export const submitReview = createServerFn({ method: "POST" })
  .inputValidator(parseInput)
  .handler(async ({ data }): Promise<SubmitReviewResult> => {
    const { verifyRewardIdentity } = await import("@/lib/reward-identity.server");
    await verifyRewardIdentity(data);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: r } = await supabaseAdmin
      .from("reservations")
      .select("id, tour_id, status, payment_status, customer_name, traveler_name, tours ( depart_date )")
      .eq("reservation_number", data.reservationNumber)
      .maybeSingle();
    if (!r) throw new Error(REVIEW_ERRORS.NOT_PAID);
    const departDate = (r.tours as unknown as { depart_date: string } | null)?.depart_date ?? "9999-12-31";
    const ok = reviewEligibility(r, departDate, koreaToday());
    if (!ok.ok) throw new Error(ok.reason);

    const { error } = await supabaseAdmin.from("tour_reviews").insert({
      tour_id: r.tour_id,
      reservation_id: r.id,
      reviewer_name: maskRewardName(r.traveler_name || r.customer_name),
      rating: data.rating,
      content: data.content,
    });
    if (error) {
      if (error.code === "23505") throw new Error(REVIEW_ERRORS.DUPLICATE);
      throw new Error("후기를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }

    const { issueRewardCodes } = await import("@/lib/rewards.functions");
    await issueRewardCodes();
    const { data: code } = await supabaseAdmin
      .from("reward_codes")
      .select("code, expires_at, discount_percent, used_at")
      .eq("source_reservation_number", data.reservationNumber)
      .maybeSingle();
    if (!code || code.used_at) return { rewardCode: null, rewardExpiresAt: null, discountPercent: null };
    return { rewardCode: code.code, rewardExpiresAt: code.expires_at, discountPercent: code.discount_percent };
  });
