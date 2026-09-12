import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { INVITE_CONFIG } from "@/lib/invite-config";

export type InviteSummary = {
  code: string;
  invitedCount: number;
  paidInvitedCount: number;
  rewardCount: number;
  rewardWon: number;
};

const phoneSchema = z
  .string()
  .trim()
  .min(9)
  .max(20)
  .regex(/^[0-9-]+$/, { message: "연락처는 숫자와 - 만 입력할 수 있어요." });

const inviteSchema = z.object({
  phone: phoneSchema,
  name: z.string().trim().max(30).optional().default(""),
});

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
  .inputValidator((data: unknown) => inviteSchema.parse(data))
  .handler(async ({ data }): Promise<InviteSummary> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await issueInviteRewards();

    const { data: code, error } = await supabaseAdmin.rpc("get_or_create_referral_code", {
      p_phone: data.phone,
      p_name: data.name ?? "",
    });
    if (error) throw new Error("초대 링크를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");

    const { data: referrals } = await supabaseAdmin
      .from("referrals")
      .select("invitee_reservation_number, rewarded_at")
      .eq("referrer_phone", data.phone);

    const { data: rewards } = await supabaseAdmin
      .from("reward_codes")
      .select("discount_won")
      .eq("phone", data.phone)
      .eq("kind", "invite");

    return {
      code: (code as unknown as string) ?? "",
      invitedCount: (referrals ?? []).length,
      paidInvitedCount: (referrals ?? []).filter((r) => r.rewarded_at).length,
      rewardCount: (rewards ?? []).length,
      rewardWon: (rewards ?? []).reduce((sum, r) => sum + (r.discount_won ?? 0), 0),
    };
  });
