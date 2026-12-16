import { createServerFn } from "@tanstack/react-start";
import { INVITE_CONFIG } from "@/lib/invite-config";
import { parseRewardIdentity } from "@/lib/reward-identity";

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
    await verifyRewardIdentity(data, { requirePaid: true });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 초대 링크와 초대 현황의 주인은 전화번호가 아니라 결제 완료된 이 예약입니다.
    const { data: code, error } = await supabaseAdmin.rpc("get_or_create_referral_code_for_reservation", {
      p_reservation_number: data.reservationNumber,
    });
    if (error) throw new Error("초대 링크를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");

    const { data: referralRows, error: referralError } = await supabaseAdmin
      .from("referrals")
      .select("rewarded_at")
      .eq("referrer_reservation_number", data.reservationNumber);

    const { data: rewardRows, error: rewardError } = await supabaseAdmin
      .from("reward_codes")
      .select("discount_won")
      .eq("owner_reservation_number", data.reservationNumber)
      .like("source_reservation_number", "REF-%")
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
