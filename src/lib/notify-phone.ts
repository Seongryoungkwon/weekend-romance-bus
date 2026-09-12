/**
 * 안내 문자(결제완료 · D-1 등) 발송 대상 연락처를 고르는 헬퍼.
 *
 * 실제 탑승 대표자 연락처(traveler_phone)가 있으면 그쪽으로 보내고,
 * 없으면 예약자(결제자) 연락처(phone)로 보냅니다.
 *
 * 주의: 본인확인 · 예약조회 · 취소 · 환불 로직에는 절대 사용하지 마세요.
 * 그런 기능은 항상 예약자 연락처(phone)만 기준으로 동작해야 합니다.
 */
export type NotifyTarget = {
  phone: string;
  travelerPhone?: string | null;
  traveler_phone?: string | null;
  customerName?: string | null;
  customer_name?: string | null;
  travelerName?: string | null;
  traveler_name?: string | null;
};

export function getNotifyPhone(reservation: NotifyTarget): string {
  const traveler = (reservation.travelerPhone ?? reservation.traveler_phone ?? "").trim();
  return traveler || reservation.phone;
}

/** 문자 수신자 이름 (탑승자 이름이 있으면 그 이름) */
export function getNotifyName(reservation: NotifyTarget): string {
  const traveler = (reservation.travelerName ?? reservation.traveler_name ?? "").trim();
  return traveler || (reservation.customerName ?? reservation.customer_name ?? "").trim();
}

/** 탑승자 정보가 예약자와 따로 등록되어 있는지 */
export function hasSeparateTraveler(reservation: NotifyTarget): boolean {
  return Boolean((reservation.travelerPhone ?? reservation.traveler_phone ?? "").trim());
}
