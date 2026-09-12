/** 초대 링크로 들어온 방문자의 초대 코드를 이 기기에 기억해 둡니다. */
const KEY = "nangman-referral-code";

export function captureReferralFromUrl() {
  if (typeof window === "undefined") return;
  const code = new URLSearchParams(window.location.search).get("ref");
  if (!code) return;
  const clean = code.trim().toUpperCase().slice(0, 40);
  if (/^[A-Z0-9]{6,40}$/.test(clean)) {
    try {
      window.localStorage.setItem(KEY, clean);
    } catch {
      /* 저장 불가 환경은 무시 */
    }
  }
}

export function getStoredReferral(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearStoredReferral() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
}

export function buildInviteUrl(code: string) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/?ref=${code}`;
}
