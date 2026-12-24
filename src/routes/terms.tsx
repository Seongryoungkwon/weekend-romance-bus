import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { MEETING_NOTICE, REFUND_POLICY_RULES } from "@/lib/refund-policy";
import { BUSINESS } from "@/lib/business-info";

const TITLE = `이용약관 — ${BUSINESS.serviceName}`;
const DESCRIPTION = `${BUSINESS.serviceName} 당일 버스투어 예약·결제, 최소출발인원, 취소·환불, 회사와 여행자의 책임에 관한 이용약관입니다.`;

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  const company = BUSINESS.companyName;
  return (
    <LegalPage
      title="이용약관"
      intro={`이 약관은 ${company}(이하 "회사")가 "${BUSINESS.serviceName}" 서비스에서 판매하는 국내 당일 버스투어에 적용됩니다.`}
    >
      <LegalSection title="제1조 (목적)">
        <p>
          이 약관은 회사와 여행자가 맺는 국내 당일 버스투어 계약의 내용과 서로의 권리·의무를 정하는
          것을 목적으로 합니다.
        </p>
      </LegalSection>

      <LegalSection title="제2조 (용어)">
        <ul>
          <li>"여행자"는 이 약관에 동의하고 투어를 예약한 사람과 그 예약으로 함께 탑승하는 사람을 말합니다.</li>
          <li>"예약자"는 예약 화면에서 이름과 연락처를 입력하고 결제하는 사람을 말합니다.</li>
          <li>"투어"는 회사가 날짜별로 운영하는 당일 버스 여행 상품의 각 회차를 말합니다.</li>
          <li>"여행대금"은 예약 화면에 표시된 총 결제 금액을 말합니다.</li>
          <li>"최소출발인원"은 각 투어 안내 화면에 표시된, 투어가 출발하기 위해 필요한 최소 인원을 말합니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="제3조 (약관의 게시와 변경)">
        <ul>
          <li>회사는 이 약관을 서비스 화면에서 언제든 볼 수 있게 게시합니다.</li>
          <li>
            약관을 바꿀 때는 시행일 7일 전(여행자에게 불리한 변경은 30일 전)부터 서비스 화면에 알립니다.
          </li>
          <li>이미 결제를 마친 예약에는 예약 당시의 약관이 적용됩니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="제4조 (계약의 체결)">
        <ul>
          <li>
            여행자가 예약 화면에서 필수 항목을 입력하고 필수 동의를 한 뒤 예약을 접수하면 좌석이 결제
            기한까지 임시로 확보됩니다. 결제 기한은 카드 등 온라인 결제는 접수 후 30분, 계좌이체는 접수
            후 24시간(출발 전날 23시 59분을 넘지 않음)입니다.
          </li>
          <li>
            계약은 여행자가 기한 안에 결제를 마치고 예약이 확정된 때 체결됩니다. 계좌이체는 회사가
            입금을 확인한 때 확정됩니다. 기한 안에 결제하지 않으면 예약은 자동으로 취소되고 좌석은
            반환됩니다.
          </li>
          <li>
            기한이 지난 뒤 입금되거나 금액이 달라 예약을 확정하지 못하면 회사는 받은 금액을
            돌려줍니다.
          </li>
          <li>예약은 출발 전날 23시 59분(한국시간)까지 할 수 있습니다.</li>
          <li>
            회사는 잔여 좌석 부족, 허위 정보 입력 등 정당한 사유가 있으면 예약을 받지 않을 수 있습니다.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="제5조 (여행대금)">
        <ul>
          <li>
            여행대금과 포함·불포함 내역은 각 투어 안내 화면에 표시된 내용을 따릅니다. 좌석 위치에 따른
            추가 요금·할인과 어린이 요금이 있는 투어는 예약 화면의 결제 명세에 함께 표시됩니다.
          </li>
          <li>
            어린이 요금은 성인 1명 이상이 함께 탑승할 때만 적용되며, 탑승 현장에서 나이를 확인할 수 있는
            서류를 요청할 수 있습니다.
          </li>
          <li>
            여행대금은 예약할 때 결제 화면에 안내된 방법({BUSINESS.paymentAgency}의 결제 수단 또는 회사
            계좌로 이체)으로 결제합니다.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="제6조 (최소출발인원 미달 시 취소)">
        <ul>
          <li>
            예약 인원이 최소출발인원에 미치지 못하면 회사는 해당 투어를 취소할 수 있습니다.
          </li>
          <li>
            이 경우 회사는 취소를 결정하는 즉시 예약 때 입력한 연락처로 알리고, 결제 금액 전액을
            환불합니다.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="제7조 (여행자의 의무)">
        <ul>
          <li>집합 시간을 지켜 주세요. {MEETING_NOTICE}.</li>
          <li>
            여행자가 집합 시간에 늦어 버스에 타지 못한 경우는 여행자 사정에 의한 당일 취소로 보아 제11조의
            기준이 적용됩니다.
          </li>
          <li>이동 중에는 안전벨트를 매고, 안전과 일정 진행을 위한 가이드·기사의 안내에 따라 주세요.</li>
          <li>예약 때 이름, 연락처, 인원 등을 사실대로 입력해 주세요.</li>
          <li>다른 여행자에게 피해를 주거나 안전을 해치는 행동을 하면 탑승이 제한될 수 있습니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="제8조 (일정의 변경)">
        <ul>
          <li>
            회사는 날씨, 도로 사정, 방문지 사정, 여행자의 안전 등 부득이한 사유가 있으면 방문 순서나
            방문지를 바꿀 수 있고, 이 경우 여행자에게 미리 또는 현장에서 설명합니다.
          </li>
          <li>
            회사의 사정으로 포함 내역을 제공하지 못한 경우 그에 해당하는 금액을 환불합니다.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="제9조 (회사의 책임)">
        <ul>
          <li>
            회사는 투어를 준비하고 진행하면서 회사 또는 회사가 쓰는 운송 사업자·가이드 등의 고의나
            과실로 여행자에게 손해가 생긴 경우 그 손해를 배상합니다.
          </li>
          <li>
            회사가 회사 사정으로 투어를 취소하는 경우 결제 금액 전액을 환불합니다.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="제10조 (면책)">
        <ul>
          <li>
            천재지변, 기상 악화, 정부의 명령, 교통 통제 등 회사가 막을 수 없는 사유로 투어를 진행하지
            못하거나 일정이 바뀐 경우 회사는 그로 인한 손해를 배상할 책임이 없습니다. 다만 이 사유로
            투어가 취소되면 결제 금액 전액을 환불합니다.
          </li>
          <li>
            여행자의 고의나 과실, 자유 시간 중 여행자 개인 활동으로 생긴 손해는 회사에 고의나 과실이
            없는 한 회사가 책임지지 않습니다.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="refund" title="제11조 (여행자의 취소와 환불)">
        <p>
          여행자는 출발 전 언제든 예약을 취소할 수 있고, 취소 시점에 따라 아래 기준으로 환불합니다(한국시간
          기준).
        </p>
        <ul className="tabular-nums">
          {REFUND_POLICY_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p>
          취소는 <Link to="/lookup">예약 조회·취소</Link> 화면에서 예약번호와 연락처로 할 수 있으며,
          환불은 결제한 수단으로 처리됩니다. 계좌이체로 결제한 경우에는 예약자가 알려 준 계좌로 회사가
          직접 송금합니다. 같은 내용은 <Link to="/refund">취소·환불 규정</Link>에서도
          볼 수 있어요.
        </p>
      </LegalSection>

      <LegalSection title="제12조 (개인정보)">
        <p>
          회사는 예약과 투어 진행에 필요한 범위에서만 개인정보를 수집·이용하며, 자세한 내용은{" "}
          <Link to="/privacy">개인정보처리방침</Link>을 따릅니다.
        </p>
      </LegalSection>

      <LegalSection title="제13조 (분쟁의 해결)">
        <ul>
          <li>
            투어 이용과 관련한 불만이나 문의는 <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
            로 접수하며, 회사는 성실하게 답변합니다.
          </li>
          <li>
            회사와 여행자 사이에 합의가 되지 않으면 한국소비자원 또는 소비자분쟁조정위원회에 조정을
            신청할 수 있습니다.
          </li>
          <li>이 약관에 정하지 않은 사항은 관련 법령과 일반 관례를 따릅니다.</li>
          <li>소송이 필요한 경우 관할 법원은 민사소송법에 따라 정합니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="부칙">
        <p>이 약관은 {BUSINESS.legalEffectiveDate}부터 시행합니다.</p>
        <p className="text-xs text-muted-foreground">
          {company} ({BUSINESS.companyNameEn}) · 대표 {BUSINESS.representative} · 사업자등록번호{" "}
          {BUSINESS.businessNumber} · {BUSINESS.tourismLicense}
        </p>
      </LegalSection>
    </LegalPage>
  );
}
