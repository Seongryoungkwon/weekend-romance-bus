import { ADMIN_DENIED_MESSAGE, isAllowedAdmin, normalizeAdminEmail } from "@/lib/admin-access";

export type AdminStatus = { isAdmin: boolean; email: string };

/**
 * 로그인한 사용자(검증된 JWT의 userId)가 관리자 허용 목록(admin_users)에 있는지 확인합니다.
 * 서버 핸들러·미들웨어 안에서만 호출하세요.
 */
export async function getAdminStatus(userId: string): Promise<AdminStatus> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  const user = data?.user;
  if (error || !user) return { isAdmin: false, email: "" };
  const email = normalizeAdminEmail(user.email);
  if (!email) return { isAdmin: false, email };

  const { data: rows, error: listError } = await supabaseAdmin
    .from("admin_users")
    .select("email, user_id")
    .eq("email", email);
  if (listError) throw new Error("관리자 권한을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");

  const isAdmin = isAllowedAdmin(
    { email, emailConfirmed: Boolean(user.email_confirmed_at), isAnonymous: Boolean(user.is_anonymous) },
    (rows ?? []).map((r) => r.email),
  );
  // 참고용으로 첫 로그인 때 계정 ID를 적어 둡니다 (권한 판단은 확인된 이메일 기준).
  if (isAdmin && rows?.[0] && rows[0].user_id !== userId) {
    await supabaseAdmin.from("admin_users").update({ user_id: userId }).eq("email", email);
  }
  return { isAdmin, email };
}

export async function assertAdminUser(userId: string): Promise<{ email: string }> {
  const status = await getAdminStatus(userId);
  if (!status.isAdmin) throw new Error(ADMIN_DENIED_MESSAGE);
  return { email: status.email };
}
