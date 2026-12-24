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

const GROUP_KEY = "jaemiro.booking-group";

/** 모임에서 예약했다면 결제를 마친 뒤 그 모임으로 돌아갈 수 있게 기억해 둡니다. */
export function rememberBookingGroup(reservationNumber: string, group: string, survey: string) {
  try {
    window.sessionStorage.setItem(GROUP_KEY, JSON.stringify({ reservationNumber, group, survey }));
  } catch {
    /* 저장 불가 환경은 무시 */
  }
}

export function recallBookingGroup(reservationNumber: string) {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(GROUP_KEY) ?? "null") as {
      reservationNumber?: unknown;
      group?: unknown;
      survey?: unknown;
    } | null;
    if (value?.reservationNumber !== reservationNumber) return null;
    if (typeof value.group !== "string" || typeof value.survey !== "string") return null;
    return { group: value.group, survey: value.survey };
  } catch {
    return null;
  }
}
