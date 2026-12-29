import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exploreOp, type Listing, type Photo } from "./club-explore";
import { travelDb } from "./group-rpc";

export const exploreClub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => exploreOp.parse(d))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error, data: result } = await travelDb(supabaseAdmin).rpc("club_explore", {
      p_actor: context.userId,
      p_op: data,
    });
    if (error || !result) {
      if (error?.code === "23505") throw new Error("다른 별명을 입력해 주세요.");
      if (error?.message === "ALBUM_FULL")
        throw new Error("사진 40장이 찼어요. 먼저 사진을 삭제해 주세요.");
      if (error?.message === "CLUB_CLOSED") throw new Error("모집이 종료되었어요.");
      throw new Error("클럽 접근 권한과 연결 상태를 확인해 주세요.");
    }
    return {
      list: data.type === "list" ? (result as unknown as Listing[]) : [],
      photos: data.type === "photos" ? (result as unknown as Photo[]) : [],
    };
  });
