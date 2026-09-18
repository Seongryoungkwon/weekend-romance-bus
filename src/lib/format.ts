const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function parts(isoDate: string) {
  const [y = 1970, m = 1, d = 1] = isoDate.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
  return { y, m, d, weekday };
}

export function formatPrice(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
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

export function seatLabel(remaining: number, status: string) {
  if (status === "finished") return "종료된 투어";
  if (status === "closed" || remaining === 0) return "마감";
  if (remaining > 0 && remaining <= 5) return "마감임박";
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
