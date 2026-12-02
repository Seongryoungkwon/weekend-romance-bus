/** 관리자 허용 판단 (순수 함수). 확인된 이메일이 허용 목록에 있을 때만 관리자입니다. */
export const ADMIN_DENIED_MESSAGE = "관리자 권한이 없는 계정이에요";

export type AdminAuthUser = { email: string | null | undefined; emailConfirmed: boolean; isAnonymous?: boolean };

export function normalizeAdminEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

export function isAllowedAdmin(user: AdminAuthUser, allowedEmails: readonly string[]): boolean {
  const email = normalizeAdminEmail(user.email);
  if (!email || !user.emailConfirmed || user.isAnonymous) return false;
  return allowedEmails.some((allowed) => normalizeAdminEmail(allowed) === email);
}
