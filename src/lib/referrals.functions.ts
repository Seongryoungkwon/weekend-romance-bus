import { createServerFn } from "@tanstack/react-start";
import { INVITE_CONFIG } from "@/lib/invite-config";
import { normalizePhone, parseRewardIdentity } from "@/lib/reward-identity";

export type InviteSummary = {
  code: string;
  invitedCount: number;
  paidInvitedCount: number;
  rewardCount: number;
  rewardWon: number;
};

/** 결제 완료된 초대 예약에 대해 양쪽 할인 코드를 발급합니다. */
export async function issueInviteRewards() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.rpc("issue_invite_rewards", {
    p_amount: INVITE_CONFIG.discountWon,
    p_valid_days: INVITE_CONFIG.validDays,
  });
}

/** 내 초대 코드와 초대 현황을 조회합니다 (없으면 새로 만들어 줍니다). */
export const getInviteSummary = createServerFn({ method: "POST" })
  .inputValidator(parseRewardIdentity)
  .handler(async ({ data }): Promise<InviteSummary> => {
    const { verifyRewardIdentity } = await import("@/lib/reward-identity.server");
    const reservation = await verifyRewardIdentity(data);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await issueInviteRewards();

    // 연락처는 DB에 숫자만 저장되고 data.phone도 정규화된 값이므로 단순 비교로 충분합니다.
    const { data: code, error } = await supabaseAdmin.rpc("get_or_create_referral_code", {
      p_phone: data.phone,
      p_name: normalizePhone(reservation.phone) === data.phone
        ? reservation.customer_name : reservation.traveler_name ?? "",
    });
    if (error) throw new Error("초대 링크를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");

    const { data: referralRows, error: referralError } = await supabaseAdmin
      .from("referrals")
      .select("referrer_phone, rewarded_at")
      .eq("referrer_phone", data.phone);

    const { data: rewardRows, error: rewardError } = await supabaseAdmin
      .from("reward_codes")
      .select("phone, discount_won")
      .eq("phone", data.phone)
      .eq("kind", "invite");

    if (referralError || rewardError) throw new Error("초대 현황을 불러오지 못했어요.");
    const referrals = referralRows ?? [];
    const rewards = rewardRows ?? [];

    return {
      code: (code as unknown as string) ?? "",
      invitedCount: (referrals ?? []).length,
      paidInvitedCount: (referrals ?? []).filter((r) => r.rewarded_at).length,
      rewardCount: (rewards ?? []).length,
      rewardWon: (rewards ?? []).reduce((sum, r) => sum + (r.discount_won ?? 0), 0),
    };
  });
