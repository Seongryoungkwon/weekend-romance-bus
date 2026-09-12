/** 찜하기(위시리스트) — 로그인 기능이 없어 localStorage에 저장합니다. */
const KEY = "nangman-wishlist";
const EVENT = "nangman-wishlist-change";

export function loadWishlist(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function save(ids: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* 저장 공간이 없으면 무시 */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function isWishlisted(tourId: string) {
  return loadWishlist().includes(tourId);
}

/** 찜 상태를 토글하고 새 상태(찜 여부)를 돌려줍니다. */
export function toggleWishlist(tourId: string): boolean {
  const ids = loadWishlist();
  const next = ids.includes(tourId) ? ids.filter((id) => id !== tourId) : [tourId, ...ids];
  save(next);
  return next.includes(tourId);
}

export function removeWishlist(tourId: string) {
  save(loadWishlist().filter((id) => id !== tourId));
}

export function subscribeWishlist(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export const WISHLIST_EVENT = EVENT;
