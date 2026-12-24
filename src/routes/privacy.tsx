import { createFileRoute } from "@tanstack/react-router";
import { LegalFacts, LegalPage, LegalSection, NeedsCheck } from "@/components/legal-page";
import { BUSINESS, contactPhone } from "@/lib/business-info";
import { BOOKING_PRIVACY_SUMMARY } from "@/lib/required-consent";

const TITLE = `개인정보처리방침 — ${BUSINESS.serviceName}`;
const DESCRIPTION = `${BUSINESS.serviceName}가 예약·결제·투어 진행 과정에서 수집하는 개인정보 항목, 이용 목적, 보유 기간, 위탁·국외 이전, 이용자 권리를 안내합니다.`;

export const Route = createFileRoute("/privacy")({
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
  component: PrivacyPage,
});

function PrivacyPage() {
  const company = BUSINESS.companyName;
  const phone = contactPhone();
  const mail = <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>;

  return (
    <LegalPage
      title="개인정보처리방침"
      intro={
        <>
          {company}(이하 "회사")는 "{BUSINESS.serviceName}" 서비스를 운영하면서 아래와 같이
          개인정보를 처리합니다. 일반 예약은 비회원도 이용할 수 있으며 모임 기능은 로그인이
          필요합니다. <span className="whitespace-nowrap">[확인 필요]</span> 표시는 회사가 사실
          확인을 마치는 대로 채울 항목입니다.
        </>
      }
    >
      <LegalSection title="1. 수집하는 개인정보 항목과 수집 방법">
        <p>
          회사는 이용자가 화면에 직접 입력하거나 서비스 이용 과정에서 만들어지는 아래 정보를
          수집합니다.
        </p>
        <LegalFacts
          rows={[
            {
              label: "재미로클럽",
              value:
                "승인된 회원은 별명, 역할, 일정과 참석 여부, 대화, 공지, 투표 결과와 월별 회계 합계를 볼 수 있습니다. 공지 확인자는 총무와 운영진에게 표시됩니다. 오프라인 회원은 당사자가 동의한 별명으로 등록합니다. 개인별 회비 내역은 본인과 총무, 별도 정산 내역은 총무와 정산 당사자에게만 표시됩니다. 계좌 조회·이체·자동 출금은 하지 않습니다.",
            },
            {
              label: "모임여행",
              value:
                "로그인 이메일과 계정 식별자, 별명, 소속 모임, 참여 의향과 희망 승차지, 대화, 공지, 준비금·경비 기록, 연결한 예약과 탑승 기록을 모임 운영과 여행여권 표시에 이용합니다. 승인된 멤버에게는 별명·글·공동경비와 집계가 보이며 준비금은 총무만 봅니다. 초대 링크를 가진 사람에게는 참여 전에도 모임 이름, 총무 별명, 참여 인원 수가 보입니다. 모임통장과 연결하거나 돈을 보관하지 않습니다.",
            },
            {
              label: "투어 예약",
              value: (
                <>
                  {BOOKING_PRIVACY_SUMMARY.items}. 예약번호, 예약·취소 일시, 필수 동의 일시, 광고성
                  정보 수신 동의 여부와 동의 일시(선택), 사용한 할인 코드와 할인 금액, 현장 탑승
                  확인 일시가 함께 기록됩니다. 어린이는 인원수만 받으며 이름이나 생년월일은 받지
                  않습니다.
                </>
              ),
            },
            {
              label: "결제 · 환불",
              value: (
                <>
                  결제 식별값(결제 키, 주문번호), 결제 수단 종류, 결제 금액, 승인·취소 일시, 환불
                  금액·환불 비율·취소 사유. 카드번호, 계좌번호 등 결제 수단 정보는{" "}
                  {BUSINESS.paymentAgency}
                  결제창에 직접 입력되며 회사는 저장하지 않습니다. 계좌이체로 결제하면 입금자명과
                  입금 알림 일시, 환불 송금 여부와 일시를 기록합니다. 환불받을 계좌(은행, 계좌번호,
                  예금주)는 고객이 문의로 알려 준 내용을 송금에만 쓰고 예약 시스템에는 저장하지
                  않습니다.
                </>
              ),
            },
            {
              label: "빈자리 알림 신청",
              value: "휴대전화번호, 이름(선택), 신청한 투어",
            },
            {
              label: "친구 초대 · 재참여 혜택",
              value:
                "초대한 사람의 이름·휴대전화번호와 초대 코드, 초대받아 예약한 사람의 이름·휴대전화번호·예약번호, 혜택(할인 코드) 발급·사용 내역",
            },
            {
              label: "후기 작성",
              value:
                "별점, 후기 내용, 일부를 가린 작성자 이름, 해당 예약·투어. 예약번호와 연락처로 본인 예약을 확인한 뒤 작성됩니다.",
            },
            {
              label: "예약 조회 · 취소 · 혜택 확인",
              value:
                "본인 확인을 위해 입력하는 예약번호와 휴대전화번호(저장된 예약과 대조하는 데만 사용)",
            },
            {
              label: "관리자 로그인",
              value:
                "운영자의 이메일 주소, 로그인 기록, 비밀번호와 2단계 인증 등록 정보, 예약 관리 작업 기록(작업자 이메일, 작업 내용, 예약번호, 일시). 일반 이용자에게는 해당하지 않습니다.",
            },
            {
              label: "자동으로 만들어지는 정보",
              value:
                "예약 진행 단계 기록(브라우저 탭마다 임의로 만든 식별값, 투어, 진행 단계, 예약번호)과 아래 7항의 방문 통계",
            },
          ]}
        />
        <p>만 14세 미만 아동의 개인정보는 직접 수집하지 않습니다.</p>
      </LegalSection>

      <LegalSection title="2. 개인정보의 이용 목적">
        <ul>
          <li>{BOOKING_PRIVACY_SUMMARY.purpose}</li>
          <li>탑승자 명단 작성과 현장 탑승 확인, 예약자에 한한 투어 단체 대화방 안내</li>
          <li>
            나이대·성별: 투어 참가자 구성 안내와 운영 통계 (개인을 알아볼 수 없는 형태로 표시)
          </li>
          <li>빈자리 알림 신청자에게 좌석이 생겼을 때 안내</li>
          <li>친구 초대·재참여 혜택의 발급, 중복·부정 사용 방지</li>
          <li>후기 게시 (작성자 이름은 일부를 가려서 표시)</li>
          <li>광고성 정보 수신에 동의한 경우에 한해 새 투어와 할인 혜택 안내</li>
          <li>서비스 개선을 위한 예약 단계별 이용 통계</li>
        </ul>
      </LegalSection>

      <LegalSection title="3. 보유 기간">
        <p>
          회사는 수집 목적을 달성하면 개인정보를 지체 없이 파기합니다. 다만 아래 정보는 법령에 따라
          정해진 기간 동안 보관합니다.
        </p>
        <LegalFacts
          rows={[
            {
              label: "계약 · 청약철회 기록",
              value: "5년 (전자상거래 등에서의 소비자보호에 관한 법률)",
            },
            { label: "대금결제 · 재화 공급 기록", value: "5년 (같은 법)" },
            { label: "소비자 불만 · 분쟁처리 기록", value: "3년 (같은 법)" },
            { label: "광고성 정보 수신 동의", value: "동의를 철회할 때까지" },
            {
              label: "빈자리 알림 신청 정보",
              value: "해당 투어가 끝나거나 신청 목적을 달성할 때까지",
            },
            {
              label: "환불받을 계좌",
              value: "환불 송금을 마칠 때까지. 송금 내역은 대금결제 기록으로 5년간 보관",
            },
            {
              label: "예약 관리 작업 기록",
              value: "관련 예약의 거래 기록 보관 기간까지",
            },
            {
              label: "친구 초대 · 혜택 정보",
              value: "혜택의 사용 또는 유효기간 만료 후 관련 거래 기록 보관 기간까지",
            },
            { label: "후기", value: "게시를 중단하거나 작성자가 삭제를 요청할 때까지" },
            {
              label: "모임 정보 (별명, 여행 대화, 날짜 답변)",
              value:
                "모임에서 나가거나 모임을 없앨 때까지. 재미로클럽에 쓴 글과 참석 답변, 회비·정산 기록은 모임을 없앨 때까지 남고, 회비·정산 기록이 있으면 별명도 함께 남습니다. 연결된 예약은 위 거래 기록 기간을 따릅니다.",
            },
            { label: "그 밖의 정보", value: "수집 목적을 달성할 때까지" },
          ]}
        />
      </LegalSection>

      <LegalSection title="4. 개인정보 처리의 위탁">
        <p>회사는 서비스 제공을 위해 아래 업무를 외부에 맡기고 있습니다.</p>
        <LegalFacts
          rows={[
            {
              label: BUSINESS.paymentAgency,
              value:
                "결제 승인과 취소·환불 처리. 전달 항목: 주문번호, 결제 금액, 주문명(투어 이름), 결제창에서 이용자가 직접 입력하는 결제 수단 정보",
            },
            {
              label: `Lovable (${BUSINESS.hostingProvider})`,
              value: `서비스 화면 제공(호스팅), 데이터베이스·파일 저장, 관리자 로그인 처리, 방문 통계. 연락처: ${BUSINESS.hostingEmail}`,
            },
            {
              label: "투어 운행 인력",
              value: (
                <>
                  투어 당일 가이드·기사가 탑승자 명단(이름, 연락처, 인원, 승차 지점, 좌석,
                  요청사항)을 열람합니다. 열람 링크는 출발 다음 날 만료됩니다. 가이드·기사가 회사
                  소속인지 외부 운송 사업자인지와 그 업체명 <NeedsCheck />
                </>
              ),
            },
          ]}
        />
        <p>
          현재 문자·알림톡 자동 발송 기능은 운영하지 않으며, 발송 업무를 맡기게 되면 이 방침에
          추가합니다.
        </p>
      </LegalSection>

      <LegalSection title="5. 개인정보의 국외 이전">
        <p>서비스의 데이터베이스가 해외에 있어, 예약 정보가 아래와 같이 국외에 보관됩니다.</p>
        <LegalFacts
          rows={[
            { label: "이전되는 국가", value: "미국 (데이터베이스 서버 위치: 미국 서부 오리건)" },
            {
              label: "이전받는 자",
              value: (
                <>
                  {BUSINESS.hostingProvider} (주소: {BUSINESS.hostingAddress}, 연락처:{" "}
                  {BUSINESS.hostingEmail}) 및 그 기반 서비스 사업자. 화면 제공(호스팅) 서버의 위치{" "}
                  <NeedsCheck />
                </>
              ),
            },
            {
              label: "이전 항목",
              value: "위 1항의 수집 항목 전체 (카드번호 등 결제 수단 정보 제외)",
            },
            {
              label: "이전 시기와 방법",
              value: "이용자가 정보를 입력하거나 서비스를 이용하는 때마다 암호화된 통신으로 전송",
            },
            { label: "이전 목적", value: "서비스 운영을 위한 데이터 저장과 화면 제공" },
            { label: "보유 · 이용 기간", value: "위 3항의 보유 기간과 같음" },
            {
              label: "거부 방법",
              value:
                "국외 이전을 원하지 않으면 예약을 진행하지 않거나 아래 문의처로 삭제를 요청할 수 있습니다. 이 경우 서비스 이용이 어려울 수 있습니다.",
            },
          ]}
        />
      </LegalSection>

      <LegalSection title="6. 개인정보의 제3자 제공">
        <p>
          회사는 위 4항과 5항에서 밝힌 경우 외에는 개인정보를 외부에 제공하지 않습니다. 다만 법령에
          따라 수사기관 등이 적법한 절차로 요청하는 경우는 예외로 합니다.
        </p>
      </LegalSection>

      <LegalSection title="7. 방문 통계와 기기에 저장되는 정보">
        <p>
          이 사이트는 Lovable의 방문 통계를 사용합니다. 이 통계는 쿠키를 쓰지 않고, 이용자의 기기에
          아무것도 저장하지 않으며, IP 주소를 보관하지 않고, 방문자가 누구인지 식별하지 않습니다.
          Lovable이 회사를 대신해 이 데이터를 수집하며, 처리 방식은{" "}
          <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">
            Lovable 개인정보처리방침
          </a>
          에서 확인할 수 있습니다.
        </p>
        <ul>
          <li>
            기록하는 내용: 방문한 페이지, 유입 경로, 국가, 브라우저, 운영체제, 기기 종류, 머문 시간,
            페이지 속도, 오류, 누른 버튼·링크, 좌석 선택 단계 진행 기록
          </li>
          <li>상세 데이터는 90일, 일별 요약은 1년 동안 보관됩니다.</li>
          <li>
            버튼 누름과 그 밖의 동작은 모든 방문자에 대해 기록하되, 브라우저가 '추적 거부(Global
            Privacy Control)' 신호를 보내면 기록하지 않습니다.
          </li>
          <li>
            기본 방문 통계(방문한 페이지, 머문 시간, 페이지 속도, 오류)는 모든 방문자에 대해
            집계합니다. 쿠키를 쓰지 않고 방문자를 식별하지 않습니다.
          </li>
        </ul>
        <p>
          호스팅 사업자가 꼭 필요한 쿠키 한 개를 설정합니다. 불러오는 모든 페이지가 같은 버전의
          사이트에서 오도록 하는 용도이며, 이용자에 관한 정보를 담지 않고 7일 안에 만료됩니다.
        </p>
        <p>이용 편의를 위해 아래 정보는 서버가 아니라 이용자의 브라우저에만 저장됩니다.</p>
        <ul>
          <li>찜한 투어 목록, 최근 예약번호 목록(투어 이름·출발일 포함), 친구 초대 코드</li>
          <li>
            예약 직후 완료 화면에 표시하기 위한 예약자 이름·연락처·요청사항과 예약 단계 식별값 (탭을
            닫으면 지워집니다)
          </li>
          <li>관리자 로그인 상태 (운영자만 해당)</li>
        </ul>
        <p>브라우저 설정에서 사이트 데이터를 지우면 위 정보가 삭제됩니다.</p>
        <p>
          그 밖에 글꼴 파일은 외부 배포 서버(jsDelivr)에서, 결제 화면은 {BUSINESS.paymentAgency}에서
          불러오며, 이 과정에서 해당 사업자에게 접속 정보(IP 주소 등)가 전달될 수 있습니다.
        </p>
      </LegalSection>

      <LegalSection title="8. 이용자의 권리와 행사 방법">
        <ul>
          <li>
            이용자는 언제든 자신의 개인정보에 대해 열람, 정정, 삭제, 처리 정지를 요청하고 동의를
            철회할 수 있습니다.
          </li>
          <li>
            {mail}로 예약번호와 연락처를 알려 주시면 본인 확인 후 10일 안에 처리합니다. 대리인이
            요청할 때는 위임장을 함께 보내 주세요.
          </li>
          <li>법령에 따라 보관해야 하는 정보는 그 기간이 끝난 뒤에 삭제합니다.</li>
          <li>광고성 정보 수신 동의는 같은 방법으로 언제든 철회할 수 있습니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="9. 파기 절차와 방법">
        <ul>
          <li>보유 기간이 끝나거나 목적을 달성한 개인정보는 지체 없이 파기합니다.</li>
          <li>법령에 따라 보관하는 정보는 그 목적으로만 이용하고 기간이 끝나면 파기합니다.</li>
          <li>전자 파일은 복구할 수 없는 방법으로 삭제하고, 종이 문서는 분쇄하거나 소각합니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="10. 안전성 확보 조치">
        <ul>
          <li>모든 화면과 데이터 전송은 암호화된 통신(HTTPS)으로 이루어집니다.</li>
          <li>
            예약·연락처 정보는 서버를 거쳐서만 읽고 쓸 수 있고, 외부에서 데이터베이스에 직접 접근해
            조회할 수 없도록 접근 권한을 제한합니다.
          </li>
          <li>
            관리자 화면은 허용 목록에 등록된 이메일로 로그인하고 인증 앱의 2단계 인증까지 마친
            운영자만 이용할 수 있습니다.
          </li>
          <li>
            입금 확인, 예약 취소, 환불 송금 완료, 결제 설정 변경은 작업한 운영자와 일시를
            기록합니다.
          </li>
          <li>예약 조회·취소·혜택 확인은 예약번호와 연락처가 모두 일치할 때만 가능합니다.</li>
          <li>후기와 예약 현황 등 공개 화면에는 이름의 일부를 가려서 표시합니다.</li>
          <li>가이드·기사용 명단 링크는 투어별로 따로 만들고 출발 다음 날 만료됩니다.</li>
          <li>카드번호 등 결제 수단 정보는 회사 서버에 저장하지 않습니다.</li>
        </ul>
      </LegalSection>

      <LegalSection title="11. 개인정보 보호책임자">
        <LegalFacts
          rows={[
            { label: "성명", value: BUSINESS.privacyOfficer },
            {
              label: "연락처",
              value: phone ? (
                <>
                  {mail} · {phone}
                </>
              ) : (
                mail
              ),
            },
          ]}
        />
        <p>개인정보 침해에 대한 상담이나 신고가 필요하면 아래 기관에 문의할 수 있습니다.</p>
        <ul className="tabular-nums">
          <li>개인정보침해신고센터 (국번 없이 118)</li>
          <li>개인정보분쟁조정위원회 (1833-6972)</li>
          <li>대검찰청 (국번 없이 1301)</li>
          <li>경찰청 (국번 없이 182)</li>
        </ul>
      </LegalSection>

      <LegalSection title="12. 방침의 변경과 시행일">
        <p>
          이 방침의 내용이 바뀌면 시행일 7일 전부터 서비스 화면에 알립니다. 이 방침은{" "}
          {BUSINESS.legalEffectiveDate}부터 시행합니다.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
