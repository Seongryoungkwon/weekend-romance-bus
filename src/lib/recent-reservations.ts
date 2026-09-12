/** 이 기기에 남는 최근 예약 기록 (브라우저 저장소에만 저장됩니다). */
const KEY = "nangman-recent-reservations";
const LIMIT = 5;

export type RecentReservation = {
  reservationNumber: string;
  tourTitle: string;
  departDate: string;
  savedAt: string;
};

export function loadRecentReservations(): RecentReservation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as RecentReservation[]) : [];
    return Array.isArray(parsed) ? parsed.slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

export function saveRecentReservation(entry: Omit<RecentReservation, "savedAt">) {
  if (typeof window === "undefined") return;
  try {
    const next = [
      { ...entry, savedAt: new Date().toISOString() },
      ...loadRecentReservations().filter((r) => r.reservationNumber !== entry.reservationNumber),
    ].slice(0, LIMIT);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 저장소를 쓸 수 없는 환경이면 조용히 넘어갑니다.
  }
}

export function clearRecentReservations() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // 무시
  }
}
