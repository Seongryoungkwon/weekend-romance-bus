import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { INVITE_CONFIG } from "@/lib/invite-config";
import { REWARD_CONFIG } from "@/lib/reward-config";

/** 매일 한국시간 00:05에 호출되어 출발일이 지난 투어를 종료 처리하고 혜택 코드를 발급합니다. */
export const Route = createFileRoute("/api/public/jobs/finish-past-tours")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.rpc("finish_past_tours");
        if (error) return Response.json({ success: false }, { status: 500 });
        // 혜택 조회 화면은 발급을 하지 않으므로, 종료된 투어의 재참여 코드와 초대 혜택을 여기서 발급합니다.
        const again = await supabaseAdmin.rpc("issue_reward_codes", {
          p_percent: REWARD_CONFIG.discountPercent,
          p_valid_days: REWARD_CONFIG.validDays,
        });
        const invite = await supabaseAdmin.rpc("issue_invite_rewards", {
          p_amount: INVITE_CONFIG.discountWon,
          p_valid_days: INVITE_CONFIG.validDays,
        });
        if (again.error || invite.error) return Response.json({ success: false }, { status: 500 });
        return Response.json({ success: true, finished: data ?? 0 });
      },
    },
  },
});
