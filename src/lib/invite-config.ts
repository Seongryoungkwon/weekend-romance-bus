/**
 * 친구 초대 할인 기본 설정.
 * 금액·유효기간은 이 파일 한 곳만 바꾸면 전체에 반영됩니다.
 */
export const INVITE_CONFIG = {
  /** 추천인 · 신규 예약자 모두에게 주는 정액 할인 금액 (원) */
  discountWon: 5000,
  /** 발급일로부터 유효 기간 (일) */
  validDays: 90,
} as const;
