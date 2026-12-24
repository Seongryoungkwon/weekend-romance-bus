import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { clubRead, clubWrite, type ClubRecord } from "./club";
import { projectClub, reduceClub } from "./club-engine.server";

async function load(user: string, group: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const args = { p_actor: user, p_group: group };
  const res = await db.rpc("club_read", args);
  if (res.error || !res.data)
    throw new Error(
      res.error?.message === "CLUB_DENIED"
        ? "모임에 가입한 뒤 총무 승인을 받아 주세요."
        : "모임을 불러오지 못했어요.",
    );
  return { db, args, record: res.data as unknown as ClubRecord };
}
const conflict = "다른 변경이 먼저 저장됐어요. 최신 내역을 확인하고 다시 시도해 주세요.";
export const readClub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => clubRead.parse(d))
  .handler(async ({ context, data }) => {
    const { record } = await load(context.userId, data.groupId);
    return projectClub(record, data.month);
  });
export const writeClub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => clubWrite.parse(d))
  .handler(async ({ context, data }) => {
    const { db, args, record } = await load(context.userId, data.groupId);
    if (data.revision !== record.revision) throw new Error(conflict);
    const { state, settings } = reduceClub(record, data.month, data.op);
    const { error } = await db.rpc("club_commit", {
      ...args,
      p_revision: data.revision,
      p_payload: state as unknown as Json,
      p_settings: settings,
    });
    if (error)
      throw new Error(
        error.message === "CLUB_STALE"
          ? conflict
          : "저장 결과를 확인할 수 없어요. 목록을 다시 확인해 주세요.",
      );
    return true;
  });
