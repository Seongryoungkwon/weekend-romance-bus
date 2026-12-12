import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** 매일 한국시간 00:05에 호출되어 출발일이 지난 투어를 종료 처리합니다. */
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
        return Response.json({ success: true, finished: data ?? 0 });
      },
    },
  },
});
