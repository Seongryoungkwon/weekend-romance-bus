/** 관리자 허용 판단 (순수 함수). 확인된 이메일이 허용 목록에 있을 때만 관리자입니다. */
export const ADMIN_DENIED_MESSAGE = "관리자 권한이 없는 계정이에요";

export const SECOND_FACTOR_MESSAGE = "2단계 인증을 마친 뒤 이용해 주세요.";

export type AdminAuthUser = { email: string | null | undefined; emailConfirmed: boolean; isAnonymous?: boolean };

export function normalizeAdminEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

export function isAllowedAdmin(user: AdminAuthUser, allowedEmails: readonly string[]): boolean {
  const email = normalizeAdminEmail(user.email);
  if (!email || !user.emailConfirmed || user.isAnonymous) return false;
  return allowedEmails.some((allowed) => normalizeAdminEmail(allowed) === email);
}

/** 로그인 토큰이 인증 앱 코드까지 확인한 세션(aal2)인지 봅니다. 값이 없으면 통과시키지 않습니다. */
export function hasSecondFactor(claims: { aal?: unknown } | null | undefined): boolean {
  return claims?.aal === "aal2";
}

export const MIN_ADMIN_PASSWORD = 10;

/** 새 관리자 비밀번호 검사. 문제가 없으면 null을 돌려줍니다. */
export function adminPasswordProblem(password: string, repeat: string): string | null {
  if (password.length < MIN_ADMIN_PASSWORD)
    return `비밀번호는 ${MIN_ADMIN_PASSWORD}자 이상으로 정해 주세요.`;
  if (password.length > 72) return "비밀번호는 72자 이내로 정해 주세요.";
  if (password !== repeat) return "두 비밀번호가 서로 달라요.";
  return null;
}
