import { coverOrDefault } from "@/lib/tour-content";
import { maskRewardName } from "@/lib/reward-identity";
export type ReservationDetail = {
  reservationNumber: string;
  customerName: string;
  phone: string;
  headcount: number;
  boardingPoint: string;
  note: string;
  totalPrice: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  /** 계좌이체 환불 송금 상태: needed(송금 예정) · done(송금 완료) */
  refundTransfer: string | null;
  createdAt: string;
  holdExpiresAt: string | null;
  refundAmount: number;
  refundRate: number;
  cancelReason: string;
  discountCode: string;
  discountAmount: number;
  /** 실제 탑승 대표자 (예약자와 다를 때만 값이 있습니다. 본인확인에는 사용하지 않습니다.) */
  travelerName: string | null;
  travelerPhone: string | null;
  tour: {
    id: string;
    title: string;
    theme: string;
    region: string;
    departDate: string;
    meetingPlace: string;
    meetingTime: string;
    dismissalPlace: string;
    dismissalTime: string;
    coverImage: string;
    price: number;
    openChatUrl: string;
    isSocial: boolean;

  } | null;
};

export type ReservationRow = {
  reservation_number: string;
  customer_name: string;
  phone: string;
  headcount: number;
  boarding_point: string;
  note: string;
  total_price: number;
  status: string;
  payment_status: string;
  payment_method?: string;
  refund_transfer?: string | null;
  created_at: string;
  hold_expires_at?: string | null;
  payment_key?: string | null;
  refund_amount?: number | null;
  refund_rate?: number | null;
  cancel_reason?: string | null;
  discount_code?: string | null;
  discount_amount?: number | null;
  traveler_name?: string | null;
  traveler_phone?: string | null;
  tour_id: string;
};

export type TourRow = {
  id: string;
  title: string;
  theme: string;
  region: string;
  depart_date: string;
  meeting_place: string;
  meeting_time?: string | null;
  dismissal_place?: string | null;
  dismissal_time?: string | null;
  cover_image: string;
  price: number;
  is_social?: boolean | null;
};

export const RESERVATION_COLUMNS =
  "reservation_number, customer_name, phone, headcount, boarding_point, note, total_price, status, payment_status, payment_method, refund_transfer, created_at, hold_expires_at, payment_key, refund_amount, refund_rate, cancel_reason, discount_code, discount_amount, traveler_name, traveler_phone, tour_id";

export const TOUR_COLUMNS =
  "id, title, theme, region, depart_date, meeting_place, meeting_time, dismissal_place, dismissal_time, cover_image, price, is_social";


/** 오픈채팅 주소는 결제를 마치고 취소되지 않은 예약에만 보여줍니다. */
export function canSeeOpenChat(row: { status: string; payment_status: string }): boolean {
  return row.payment_status === "paid" && row.status !== "cancelled";
}

/** openChatUrl은 본인확인·결제 확인을 마친 호출부에서만 넘깁니다 (기본값: 비공개). */
export function toDetail(row: ReservationRow, tour: TourRow | null, openChatUrl = ""): ReservationDetail {
  return {
    reservationNumber: row.reservation_number,
    customerName: row.customer_name,
    phone: row.phone,
    headcount: row.headcount,
    boardingPoint: row.boarding_point,
    note: row.note,
    totalPrice: row.total_price,
    status: row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method ?? "toss",
    refundTransfer: row.refund_transfer ?? null,
    createdAt: row.created_at,
    holdExpiresAt: row.hold_expires_at ?? null,
    refundAmount: row.refund_amount ?? 0,
    refundRate: row.refund_rate ?? 0,
    cancelReason: row.cancel_reason ?? "",
    discountCode: row.discount_code ?? "",
    discountAmount: row.discount_amount ?? 0,
    travelerName: row.traveler_name ?? null,
    travelerPhone: row.traveler_phone ?? null,
    tour: tour
      ? {
          id: tour.id,
          title: tour.title,
          theme: tour.theme,
          region: tour.region,
          departDate: tour.depart_date,
          meetingPlace: tour.meeting_place,
          meetingTime: tour.meeting_time ?? "",
          dismissalPlace: tour.dismissal_place ?? "",
          dismissalTime: tour.dismissal_time ?? "",
          coverImage: coverOrDefault(tour.cover_image),
          price: tour.price,
          openChatUrl: canSeeOpenChat(row) ? openChatUrl : "",
          isSocial: Boolean(tour.is_social),

        }
      : null,
  };
}

/**
 * 결제 승인 응답용: 결제자는 본인확인(연락처)을 거치지 않았으므로 개인정보를 가립니다.
 * 이름은 가운데를 가리고 연락처·요청사항·탑승자·할인코드는 돌려주지 않습니다.
 */
export function toPayerDetail(row: ReservationRow, tour: TourRow | null, openChatUrl = ""): ReservationDetail {
  return {
    ...toDetail(row, tour, openChatUrl),
    customerName: maskRewardName(row.customer_name),
    phone: "",
    note: "",
    discountCode: "",
    travelerName: null,
    travelerPhone: null,
  };
}

export const RESERVATION_ERRORS: Record<string, string> = {
  NOT_ENOUGH_SEATS: "잔여 좌석이 부족해요. 인원을 줄이거나 다른 투어를 확인해 주세요.",
  SEAT_TAKEN: "방금 다른 분이 선택한 좌석이 있어요. 좌석을 다시 골라 주세요.",
  INVALID_CHILD_COUNT: "어린이 인원을 다시 확인해 주세요. 성인 1명 이상이 함께 타야 해요.",
  CHILD_NOT_ALLOWED: "이 투어는 어린이 요금이 없어요. 성인으로 예약해 주세요.",
  SEAT_COUNT_MISMATCH: "인원수만큼 좌석을 골라 주세요.",
  INVALID_SEAT: "선택할 수 없는 좌석이에요.",
  SEATS_NOT_ALLOWED: "이 투어는 자유석이에요.",
  BOOKING_CLOSED: "예약이 마감된 투어예요. 출발 전날까지 예약할 수 있어요.",
  TOUR_NOT_OPEN: "이 투어는 예약이 마감되었어요.",
  TOUR_NOT_FOUND: "투어 정보를 찾을 수 없어요.",
  RESERVATION_NOT_FOUND: "예약번호와 연락처가 일치하는 예약이 없어요.",
  RESERVATION_CANCELLED: "이 예약은 이미 취소되어 결제를 완료할 수 없어요.",
  AMOUNT_MISMATCH: "결제 금액이 예약 금액과 달라요. 고객센터로 문의해 주세요.",
  DEPOSIT_CLOSED: "입금을 처리할 수 없는 예약이에요. 예약 상태를 다시 확인해 주세요.",
  PAYMENT_CHANGED: "방금 결제 상태가 바뀌었어요. 예약을 다시 조회한 뒤 취소해 주세요.",
  REFUND_STALE: "이미 송금 완료로 처리했거나 송금할 환불이 없는 예약이에요.",
  INVALID_HEADCOUNT: "인원 수를 다시 확인해 주세요.",
  AGE_GROUP_REQUIRED: "나이대를 선택해 주세요.",
  GENDER_REQUIRED: "성별을 선택해 주세요.",
  REQUIRED_CONSENT_MISSING: "필수 동의 항목에 모두 동의해 주세요.",
};

export function friendlyReservationError(message: string) {
  for (const key of Object.keys(RESERVATION_ERRORS)) {
    if (message.includes(key)) return RESERVATION_ERRORS[key] as string;
  }
  return "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}
