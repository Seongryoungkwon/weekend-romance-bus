import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { REFUND_POLICY_RULES } from "@/lib/refund-policy";
import { BUSINESS } from "@/lib/business-info";

const TITLE = `취소·환불 규정 — ${BUSINESS.serviceName}`;
const DESCRIPTION = `${BUSINESS.serviceName} 당일 버스투어의 취소 기한별 환불 기준과 환불 방법을 안내합니다.`;

export const Route = createFileRoute("/refund")({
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
  component: RefundPage,
});

function RefundPage() {
  return (
    <LegalPage
      title="취소·환불 규정"
      intro="모든 기한은 한국시간 기준이며, 예약 화면과 이용약관에 같은 규정이 적용됩니다."
    >
      <LegalSection title="취소 시점별 환불 기준">
        <ul className="tabular-nums">
          {REFUND_POLICY_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </LegalSection>
      <LegalSection title="취소 방법">
        <p>
          <Link to="/lookup">예약 조회·취소</Link> 화면에서 예약번호와 연락처를 입력하면 직접 취소할 수
          있어요. 취소하는 시점에 위 기준으로 환불 금액이 계산되어 화면에 표시됩니다.
        </p>
      </LegalSection>
      <LegalSection title="환불 방법">
        <p>
          환불은 결제하신 수단으로 {BUSINESS.paymentAgency}를 통해 처리됩니다. 실제 입금·카드 취소
          반영 시점은 카드사나 은행에 따라 며칠 걸릴 수 있어요.
        </p>
        <p>
          계좌이체로 결제한 예약은 회사가 직접 송금합니다. 취소한 뒤 환불받을 은행, 계좌번호,
          예금주를 예약번호와 함께 아래 문의처로 알려 주세요. 송금을 마치면 예약 조회 화면에
          표시됩니다.
        </p>
      </LegalSection>
      <LegalSection title="문의">
        <p>
          취소·환불 문의: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
        </p>
        <p>
          자세한 계약 조건은 <Link to="/terms">이용약관</Link>에서 확인할 수 있어요.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
