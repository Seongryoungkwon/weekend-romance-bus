/**
 * 재참여 리워드 기본 설정.
 * 나중에 관리자 설정 화면에서 값만 바꿔 끼울 수 있도록 이 파일 한 곳에 모아둡니다.
 */
export const REWARD_CONFIG = {
  /** 할인율 (%) */
  discountPercent: 10,
  /** 발급일로부터 유효 기간 (일) */
  validDays: 90,
} as const;

export const REWARD_ERRORS: Record<string, string> = {
  REWARD_CODE_OWNER_MISMATCH: "이 할인코드는 발급받은 분의 예약에만 사용할 수 있어요.",
  REWARD_CODE_NOT_FOUND: "그런 할인 코드가 없어요. 코드를 다시 확인해 주세요.",
  REWARD_CODE_USED: "이미 사용된 할인 코드예요.",
  REWARD_CODE_EXPIRED: "유효기간이 지난 할인 코드예요.",
  REWARD_CODE_REVOKED: "이 할인 코드는 발급 근거가 된 예약이 취소되어 사용할 수 없어요.",
  DISCOUNT_ALREADY_APPLIED: "이미 할인 코드가 적용된 예약이에요.",
  ALREADY_PAID: "결제가 완료된 예약에는 코드를 적용할 수 없어요.",
  RESERVATION_CANCELLED: "취소된 예약에는 코드를 적용할 수 없어요.",
  RESERVATION_NOT_FOUND: "예약 정보를 찾을 수 없어요.",
};

export function friendlyRewardError(message: string) {
  for (const key of Object.keys(REWARD_ERRORS)) {
    if (message.includes(key)) return REWARD_ERRORS[key] as string;
  }
  return "할인 코드를 적용하지 못했어요. 잠시 후 다시 시도해 주세요.";
}
