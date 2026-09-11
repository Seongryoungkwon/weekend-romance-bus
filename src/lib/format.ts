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

export function seatLabel(remaining: number, status: string) {
  if (status === "finished") return "종료된 투어";
  if (status === "closed" || remaining === 0) return "마감";
  return `잔여 ${remaining}석`;
}

export function isAlmostFull(remaining: number, status: string) {
  return status === "open" && remaining > 0 && remaining <= 5;
}
