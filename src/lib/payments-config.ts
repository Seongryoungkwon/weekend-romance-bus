/**
 * TossPayments 설정값 모음 (클라이언트 안전).
 *
 * - 클라이언트 키는 공개 키이므로 프론트엔드 환경변수(VITE_TOSS_CLIENT_KEY)로 관리합니다.
 * - 시크릿 키는 서버 환경변수(TOSS_SECRET_KEY)에만 저장되며 이 파일에는 절대 넣지 않습니다.
 * - 실제 상점 키가 발급되면 환경변수 값만 교체하면 됩니다.
 */

// 토스페이먼츠 공식 문서의 공개 위젯 테스트 클라이언트 키 (심사 전 개발용 기본값)
const DOCS_TEST_CLIENT_KEY = "test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm";

export const TOSS_CLIENT_KEY =
  (import.meta.env['VITE_TOSS_CLIENT_KEY'] as string | undefined) || DOCS_TEST_CLIENT_KEY;

export const PAYMENT_CURRENCY = "KRW" as const;

/** 결제 위젯 UI 변형 키 (기본 전체 결제수단) */
export const PAYMENT_METHOD_VARIANT = "DEFAULT";
export const AGREEMENT_VARIANT = "AGREEMENT";
