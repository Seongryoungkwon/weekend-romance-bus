/**
 * 예약한 기기에서만 예약자 이름·연락처를 기억해 둡니다.
 * 결제 승인 응답은 개인정보를 가려서 오기 때문에, 예약완료 화면은 이 값으로 채웁니다.
 */
const KEY = "nangman-booking-contact";

export type BookingContact = {
  reservationNumber: string;
  customerName: string;
  phone: string;
  note: string;
};

export function rememberBookingContact(contact: BookingContact) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(contact));
  } catch {
    /* 저장 불가 환경은 무시 */
  }
}

export function recallBookingContact(reservationNumber: string): BookingContact | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<BookingContact>;
    if (value.reservationNumber !== reservationNumber) return null;
    return {
      reservationNumber,
      customerName: typeof value.customerName === "string" ? value.customerName : "",
      phone: typeof value.phone === "string" ? value.phone : "",
      note: typeof value.note === "string" ? value.note : "",
    };
  } catch {
    return null;
  }
}
