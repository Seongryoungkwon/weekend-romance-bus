import { z } from "zod";

/** 필수 동의: true만 통과합니다. 값이 없거나 false, 문자열이면 예약을 거부합니다. */
export const REQUIRED_CONSENT_MESSAGE = "필수 동의 항목에 모두 동의해 주세요.";
export const requiredConsentSchema = z.literal(true, {
  errorMap: () => ({ message: REQUIRED_CONSENT_MESSAGE }),
});

export const REQUIRED_CONSENT_LABELS = {
  terms: "이용약관 및 취소·환불 규정 동의(필수)",
  privacy: "개인정보 수집·이용 동의(필수)",
} as const;

/** 예약 화면 동의 요약과 개인정보처리방침이 같이 쓰는 예약 시 수집 내용 */
export const BOOKING_PRIVACY_SUMMARY = {
  items:
    "예약자 이름·휴대전화번호, 나이대, 성별(응답 안 함 선택 가능), 탑승 인원(어린이 인원 포함), 승차 지점, 선택 좌석, 탑승자 대표 이름·연락처(예약자와 다를 때만), 요청사항(선택)",
  purpose: "예약 접수와 본인 확인, 좌석 배정, 출발·집합 안내, 결제·취소·환불 처리, 문의 응대",
  retention:
    "관련 법령에 따라 계약·청약철회 기록 5년, 대금결제·재화 공급 기록 5년, 소비자 불만·분쟁처리 기록 3년 보관 후 파기",
  refusal: "동의하지 않을 수 있지만, 그 경우 예약을 진행할 수 없어요.",
} as const;
