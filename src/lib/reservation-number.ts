/**
 * 예약번호 입력 정규화: 하이픈·공백 등을 제거하고 대문자로 통일합니다.
 * 새 형식(NB + 무작위 8자)과 예전 형식(NB + 날짜 + 숫자) 모두 이 규칙으로 비교합니다.
 */
export function normalizeReservationNumber(input: string | null | undefined): string {
  return (input ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** 화면 표시용: 새 형식(NB + 8자)은 NB-K7Q2-M9XA처럼 읽기 쉽게 나눕니다. */
export function formatReservationNumber(input: string | null | undefined): string {
  const value = normalizeReservationNumber(input);
  if (/^NB[A-Z0-9]{8}$/.test(value)) {
    return `${value.slice(0, 2)}-${value.slice(2, 6)}-${value.slice(6)}`;
  }
  return value;
}
