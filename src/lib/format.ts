const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function parts(isoDate: string) {
  const [y = 1970, m = 1, d = 1] = isoDate.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
  return { y, m, d, weekday };
}

export function formatPrice(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

/** 숫자만 저장된 연락처를 "010-1234-5678" 형태로 표시합니다. */
export function formatPhone(phone: string | null | undefined) {
  const digits = (phone ?? "").replace(/[^0-9]/g, "");
  if (digits.length === 11) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return digits;
}

export function formatDate(isoDate: string) {
  const { m, d, weekday } = parts(isoDate);
  return `${m}월 ${d}일 (${weekday})`;
}

export function formatFullDate(isoDate: string) {
  const { y, m, d, weekday } = parts(isoDate);
  return `${y}년 ${m}월 ${d}일 (${weekday})`;
}

/** "9/13(토)" 형태의 짧은 날짜 */
export function formatShortDate(isoDate: string) {
  const { m, d, weekday } = parts(isoDate);
  return `${m}/${d}(${weekday})`;
}

/** "07:00" → "오전 7시" / "오후 7시 30분" */
export function formatKoreanTime(time: string) {
  if (!time) return "";
  const [h = 0, min = 0] = time.split(":").map(Number);
  const suffix = h < 12 ? "오전" : "오후";
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return min === 0 ? `${suffix} ${hour12}시` : `${suffix} ${hour12}시 ${min}분`;
}

/** "9월 13일(토) 오전 7시" 형태의 출발일시 */
export function formatDepartureDateTime(isoDate: string, time: string) {
  const { m, d, weekday } = parts(isoDate);
  return `${m}월 ${d}일(${weekday}) ${formatKoreanTime(time)}`;
}

/** "1/9(토) 8시 출발" 형태의 한 줄 요약용 출발일시 */
export function formatCompactDeparture(isoDate: string, time: string) {
  const { m, d, weekday } = parts(isoDate);
  if (!time) return `${m}/${d}(${weekday})`;
  const [h = 0, min = 0] = time.split(":").map(Number);
  const timeText = min === 0 ? `${h}시` : `${h}:${String(min).padStart(2, "0")}`;
  return `${m}/${d}(${weekday}) ${timeText}`;
}

/** 시각을 한국시간 "12월 26일 (토) 23:59"로 표시합니다. */
export function formatDeadline(iso: string) {
  const kst = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000).toISOString();
  return `${formatDate(kst.slice(0, 10))} ${kst.slice(11, 16)}`;
}

export function seatLabel(remaining: number, status: string) {
  if (status === "finished") return "종료된 투어";
  if (status === "closed" || remaining === 0) return "마감";
  return `잔여 ${remaining}석`;
}

export function isAlmostFull(remaining: number, status: string) {
  return status === "open" && remaining > 0 && remaining <= 5;
}

export function isLikelyDeparture(joined: number, minCount: number, status: string) {
  if (status !== "open" || minCount <= 0) return false;
  if (joined >= minCount) return false;
  return joined / minCount >= 0.8;
}
