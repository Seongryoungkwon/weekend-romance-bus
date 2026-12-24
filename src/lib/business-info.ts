/**
 * 사업자 · 법적 고지 정보. 푸터, 이용약관, 개인정보처리방침, 문의 안내가 모두 이 값을 씁니다.
 * 통신판매업 신고번호나 전화번호가 생기면 이 파일의 값만 채우면 됩니다 (비어 있으면 화면에 표시하지 않음).
 */
export const BUSINESS = {
  serviceName: "재미로여행",
  companyName: "재미로여행사",
  companyNameEn: "FUN & HAPPY ROAD",
  representative: "이기선",
  businessNumber: "289-04-04024",
  /** 통신판매업 신고번호. 비어 있으면 "신고 진행 중"으로 표시합니다. */
  mailOrderNumber: "",
  tourismLicense: "국내여행업 제IFEZ-C-D-4호",
  tourismLicenseIssuer: "인천광역시 경제자유구역청, 2026.8.10",
  address: "인천광역시 서해구 크리스탈로 100, 708-디95호(청라동)",
  /** 고객 문의 전화번호. 비어 있으면 사이트 어디에도 표시하지 않습니다. */
  phone: "",
  email: "seongryoung@gmail.com",
  privacyOfficer: "이기선",
  paymentAgency: "토스페이먼츠",
  /** 호스팅서비스 제공자 (전자상거래법에 따라 첫 화면에 표시) */
  hostingProvider: "Lovable Labs Incorporated",
  hostingAddress: "1 Lincoln St, Boston, MA 02111, 미국",
  hostingEmail: "privacy@lovable.dev",
  /** 이용약관 · 개인정보처리방침 시행일 */
  legalEffectiveDate: "2027년 1월 1일",
} as const;

/** 통신판매업 신고 표시 문구 */
export function mailOrderLabel(number: string = BUSINESS.mailOrderNumber) {
  const value = number.trim();
  return value ? `통신판매업 신고번호 ${value}` : "통신판매업 신고 진행 중";
}

/** 공정거래위원회 사업자정보 확인 주소 */
export function ftcBusinessInfoUrl(businessNumber: string = BUSINESS.businessNumber) {
  return `https://www.ftc.go.kr/bizCommPop.do?wrkr_no=${businessNumber.replace(/[^0-9]/g, "")}`;
}

/** 표시할 전화번호 (없으면 빈 문자열) */
export function contactPhone(phone: string = BUSINESS.phone) {
  return phone.trim();
}
