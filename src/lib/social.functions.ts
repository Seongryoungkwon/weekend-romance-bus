import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** 소셜/혼행 회차의 익명 집계 — 서버에서만 실행해 익명 직접 호출을 차단한다 */
export const getSocialTourStats = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ tourId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: stats, error } = await supabaseAdmin.rpc("social_tour_stats", {
      p_tour_id: data.tourId,
    });
    if (error) throw new Error("집계 정보를 불러오지 못했어요.");
    return stats ?? { social: false, ready: false, people: 0 };
  });
