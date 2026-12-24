import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireAdmin } from "./admin-auth";
import { adminInput, memberInput, roomSelection, type Workspace, type Ops } from "./group-travel";
import { travelDb } from "./group-rpc";

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return travelDb(supabaseAdmin);
}
const errors: Record<string, string> = {
  GROUP_DENIED: "모임 총무의 가입 승인 또는 권한 확인이 필요해요.",
  INVITE_INVALID: "초대 링크가 만료됐어요. 총무에게 새 링크를 받아 주세요.",
  NOT_ENOUGH_SEATS: "잔여석이 부족해요. 새로고침 후 확인해 주세요.",
  HOLD_UNAVAILABLE: "이번 회차의 보류 가능 시간 또는 횟수를 확인해 주세요.",
  ALREADY_VOTED: "다른 모임으로 답했어요. 해당 모임에서 투표를 수정해 주세요.",
  POLL_CLOSED: "의향 조사가 끝났어요. 선정된 회차를 확인해 주세요.",
  STAMP_REQUIRED: "실제 탑승과 귀가를 확인한 후 참여해 주세요.",
  INVALID_ROUND: "후보일, 여행비, 자유석 27석, 최소 24명인 모집 중 회차만 연결할 수 있어요.",
  LOW_MARGIN: "24명 기준 운행 잔액이 5만 원 미만이에요. 비용을 먼저 확인해 주세요.",
  DEPARTURE_NOT_READY: "유효 인원과 환불 대기, 운행 잔액을 다시 확인해 주세요.",
  REFUND_STALE: "접수 후 5분이 지났는지, 이미 처리됐는지 확인해 주세요.",
};
function failure(e: { message: string; code: string } | null) {
  if (e?.code === "23505") return new Error("이미 사용한 별명 또는 연결된 회차예요.");
  return new Error(
    errors[e?.message ?? ""] ?? "모임 데이터를 처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
  );
}
export const getGroupRoom = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => roomSelection.parse(d))
  .handler(async ({ context, data }): Promise<Workspace> => {
    const client = await db();
    const res = await client.rpc("travel_room", {
      p_user: context.userId,
      p_group: data.groupId,
      p_campaign: data.campaignId,
    });
    if (res.error || !res.data) throw failure(res.error);
    return res.data;
  });
export const updateGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => memberInput.parse(d))
  .handler(async ({ context, data }): Promise<string> => {
    const client = await db();
    const res = await client.rpc("travel_member_action", { p_user: context.userId, p_data: data });
    if (res.error || !res.data) throw failure(res.error);
    return res.data;
  });
export const getGroupConsole = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .validator((d: unknown) => z.object({ campaignId: z.string().uuid().nullable() }).parse(d))
  .handler(async ({ data }): Promise<Ops> => {
    const res = await (await db()).rpc("travel_console", { p_campaign: data.campaignId });
    if (res.error || !res.data) throw failure(res.error);
    return res.data;
  });
export const manageGroupCampaign = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .validator((d: unknown) => adminInput.parse(d))
  .handler(async ({ context, data }): Promise<string> => {
    const client = await db();
    const res = await client.rpc("travel_admin_action", { p_admin: context.userId, p_data: data });
    if (res.error || !res.data) throw failure(res.error);
    return res.data;
  });
