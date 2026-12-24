export const ADMIN_AUTH_RETURN_PATH = "/admin" as const;

type AuthReturnPath = typeof ADMIN_AUTH_RETURN_PATH | "/groups" | "/club";

const AUTH_RETURN_KEY = "jaemiro.auth-return-path";

/** OAuth는 공개 홈으로 돌아온 뒤, 세션이 확인되면 저장해 둔 경로로 이동합니다. */
export function rememberAuthReturnPath(path: AuthReturnPath) {
  sessionStorage.setItem(AUTH_RETURN_KEY, path);
}

export function clearAuthReturnPath() {
  sessionStorage.removeItem(AUTH_RETURN_KEY);
}

export function consumeAuthReturnPath(): AuthReturnPath | null {
  const path = sessionStorage.getItem(AUTH_RETURN_KEY);
  clearAuthReturnPath();
  return path === ADMIN_AUTH_RETURN_PATH || path === "/groups" || path === "/club" ? path : null;
}
