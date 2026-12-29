import { useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  Award,
  BookOpenCheck,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Link2,
  Lock,
  Plus,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stamp,
  TicketCheck,
  UsersRound,
  Vote,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { ClubPreview } from "./club-preview";
import { InquirySuccessCard } from "./inquiry-success-card";
import { action } from "./group-ui";
import {
  formatInquirySummary,
  makeInquiryCode,
  saveInquiryRecord,
  type SavedInquiry,
} from "@/lib/jaemiro-inquiries";

const MONTHLY_FLOW = [
  {
    step: "01",
    title: "모임 개설 · 1회 승인",
    leader:
      "회비 기준 설정 및 초대 회원 승인 (스마트폰이 어려운 회원은 별명으로 오프라인 명부 등록)",
    member: "초대 링크로 1회 승인받으면 다음 달에도 재가입 없이 같은 모임방 계속 이용",
    point: "상시 모임방 유지",
  },
  {
    step: "02",
    title: "일정 · 투표 · 출석 분리",
    leader: "정기 일정·투표 개설 후 공지 읽음 확인 및 당일 실제 출석 체크",
    member: "후보 투표 참여 후 확정 일정 참석 응답 (투표 · 참석 응답 · 당일 출석 3단계 분리)",
    point: "3단계 출석 집계",
  },
  {
    step: "03",
    title: "회비 수납 수동 대조",
    leader: "기존 모임통장 실제 입금 내역을 직접 확인해 완납 · 일부 납부 · 미납 상태 기록",
    member: "내 납부 상태를 확인하고 기존 모임통장에 입금 (여행사 계좌와 완전 무관)",
    point: "수동 대조로 오류 차단",
  },
  {
    step: "04",
    title: "월 결산 · 개인 대납 정산",
    leader: "공금 입출금 월별 마감 및 친구가 대신 낸 식비(N분의 1 개인 정산)를 공금과 분리 기록",
    member: "월 결산 내역과 모임 잔액을 투명하게 열람 (편집 실수 걱정 없는 읽기 전용)",
    point: "공금·개인정산 분리",
  },
  {
    step: "05",
    title: "여행 전환 · 여권 스탬프",
    leader: "여행 결정 시 최대 6석(24h) 무료 좌석 보류 후 우리 모임 전용 예약 안내 공유",
    member: "각자 승차지 선택 후 1석씩 개별 결제·취소, 왕복 탑승 후 여행여권 스탬프 적립",
    point: "총무 일괄 수금 0원",
  },
] as const;

const PASSPORT_STAGES = [
  {
    stage: "STEP 1 · 3개 도시",
    badge: "차기 코스 제안권",
    desc: "서로 다른 3곳 왕복 탑승 완료 시 우리 모임이 가고 싶은 희망 코스를 제안할 수 있습니다.",
  },
  {
    stage: "STEP 2 · 6개 도시",
    badge: "시범 여행 우선권",
    desc: "서로 다른 6곳 달성 시 신규 파일럿(시범 노선) 오픈 전 우선 신청 기회를 드립니다.",
  },
  {
    stage: "STEP 3 · 9개 도시",
    badge: "분기 후보 선정권",
    desc: "서로 다른 9곳 달성 시 다음 분기 정식 운행 후보지 선정 투표에 참여합니다.",
  },
  {
    stage: "STEP 4 · 4개 권역 12곳",
    badge: "공식 완주 증서",
    desc: "4개 권역 12개 도시 완주 시 재미로여행 공식 완주 증서와 명예 혜택을 수여합니다.",
  },
] as const;

const NON_GOALS = [
  {
    title: "계좌 자동 조회 미도입",
    desc: "오픈뱅킹 연동이나 은행 인증서를 요구하지 않으며 장부 내 계좌번호 기재를 금지합니다.",
  },
  {
    title: "여행사 내 회비 보관 금지",
    desc: "모임 내부 회비를 여행사 예치금으로 받지 않습니다. 모임통장과 여행 결제는 100% 분리됩니다.",
  },
  {
    title: "자동 출금 · 정기 과금 없음",
    desc: "모임방 개설과 장부 이용에 카드 등록이나 숨겨진 월 자동결제가 전혀 없습니다.",
  },
  {
    title: "스팸 문자 자동 발송 없음",
    desc: "회원에게 무작위 독촉 문자를 자동 발송하지 않으며 총무님이 직접 확인 후 안내합니다.",
  },
] as const;

const COMMUNITY_CARDS = [
  {
    image: "people",
    tag: "OPT-IN DISCOVERY",
    title: "관심사별 모임 찾기",
    body: "로그인 후 공개 모집을 켠 동네·취미 모임을 둘러보고, 전화번호 노출 없이 별명으로 가입을 신청할 수 있어요.",
  },
  {
    image: "album",
    tag: "PRIVATE ALBUM",
    title: "우리 모임 전용 사진첩",
    body: "여행에서 서로 찍어 준 사진을 최대 40장까지 안전하게 보관해요. 승인된 활동 회원끼리만 열람할 수 있어요.",
  },
  {
    image: "passport",
    tag: "TRAVEL PASSPORT",
    title: "디지털 여행여권 & 리워드",
    body: "본인 결제 후 왕복 탑승이 확인되면 도시 도장이 쌓이고, 재참여 할인 코드와 초대 리워드도 챙길 수 있어요.",
  },
] as const;

const CLUB_FAQS = [
  {
    q: "재미로클럽은 여행을 예약해야만 이용할 수 있나요?",
    a: "아닙니다. 여행이 없는 달에도 총무님이 매달 반복하시는 출석 투표, 회비 수납 기록, 월 결산과 개인 식비 정산을 무료로 쓰실 수 있는 상시 모임 관리 공간입니다.",
  },
  {
    q: "스마트폰이나 이메일 로그인이 어려운 회원도 함께 관리할 수 있나요?",
    a: "네. 당사자 동의를 받아 총무님이 '오프라인 회원(별명)'으로 명부에 직접 추가하시면 출석과 회비 납부 내역을 빠짐없이 함께 기록하실 수 있습니다.",
  },
  {
    q: "친구가 현장에서 대신 결제한 식비(대납)는 모임 공금과 어떻게 구분하나요?",
    a: "재미로클럽의 '정산' 탭에서 함께 식사한 인원끼리만 N분의 1로 따로 계산합니다. 모임 공금 잔액에서 중복으로 차감되지 않아 월말 통장 잔액이 정확히 맞습니다.",
  },
  {
    q: "총무 전용 '최대 6석 · 24시간 좌석 보류'는 어떻게 이용하나요?",
    a: "시범 허용된 모임 총무님이 출발 7일 전(D−7) 이전 회차에서 잔여석 내 최대 6석을 최장 24시간 무료로 잡아두실 수 있습니다. 일행이 각자 본인 자리를 결제하면 1석씩 전환되며, 미결제 좌석은 위약금 없이 자동 복원됩니다.",
  },
  {
    q: "카페나 밴드에서 친구에게 초대 링크를 받았어요. 어떻게 들어가나요?",
    a: "받으신 초대 링크를 그대로 열고 로그인한 뒤 모임에서 쓸 별명만 입력해 주세요. 새 모임을 만들 필요 없이 총무님이 승인하면 바로 우리 모임 장부와 일정을 볼 수 있습니다.",
  },
] as const;

const FEATURE_OPTIONS = [
  "후보일 투표 · 참석/출석 3단계 관리",
  "모임통장 수동 대조 회비 수납 장부",
  "공금 결산과 개인 대납 식비 분리 정산",
  "여행 시 최대 6석 · 24시간 좌석 무료 보류",
] as const;

export function ClubWelcome({
  guest = false,
  form,
  open,
  close,
}: {
  guest?: boolean;
  form: ReactNode;
  open: () => void;
  close: () => void;
}) {
  const [clubName, setClubName] = useState("");
  const [memberCount, setMemberCount] = useState("5~10명");
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    "후보일 투표 · 참석/출석 3단계 관리",
    "여행 시 최대 6석 · 24시간 좌석 무료 보류",
  ]);
  const [leaderName, setLeaderName] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [submitted, setSubmitted] = useState<SavedInquiry | null>(null);

  function toggleFeature(feat: string) {
    setSelectedFeatures((prev) =>
      prev.includes(feat) ? prev.filter((x) => x !== feat) : [...prev, feat],
    );
  }

  async function submitClubTrial(e: React.FormEvent) {
    e.preventDefault();
    if (!clubName.trim() || !leaderName.trim() || !leaderPhone.trim()) {
      toast.error("모임 이름, 총무님 성함(별명), 연락처를 입력해 주세요.");
      return;
    }
    const code = makeInquiryCode("CLB");
    const kindLabel = "재미로클럽 총무 좌석보류 · 온보딩 상담 신청";
    const summaryText = formatInquirySummary({
      code,
      kindLabel,
      fields: [
        { label: "모임 이름", value: clubName },
        { label: "활동 회원 규모", value: memberCount },
        {
          label: "관심 기능",
          value:
            selectedFeatures.length > 0 ? selectedFeatures.join(", ") : "상시 모임방 기본 기능",
        },
        { label: "총무 성함(별명)", value: leaderName },
        { label: "연락처", value: leaderPhone },
      ],
    });
    const entry: SavedInquiry = {
      id: code,
      kind: "club_trial",
      kindLabel,
      title: `${clubName.trim()} (${memberCount})`,
      contactName: leaderName.trim(),
      phone: leaderPhone.trim(),
      summaryText,
      createdAt: new Date().toISOString(),
    };
    saveInquiryRecord(entry);
    setSubmitted(entry);
    try {
      await navigator.clipboard.writeText(summaryText);
      toast.success("신청 요약서가 보관되고 클립보드에 복사되었습니다.");
    } catch {
      toast.success("신청 요약서가 생성되었습니다.");
    }
  }

  if (form) {
    return (
      <div className="space-y-3 break-keep">
        <button
          type="button"
          className="min-h-11 cursor-pointer text-base font-bold text-primary"
          onClick={close}
        >
          ← 클럽 소개로 돌아가기
        </button>
        {form}
      </div>
    );
  }

  return (
    <div className="space-y-12 break-keep sm:space-y-16">
      {/* 히어로: 아너드 클럽 스타일의 명확한 멤버십/혜택 제안 + 4대 무료 가치 보드 */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-6 py-9 text-navy-foreground shadow-lift sm:px-10 sm:py-12">
        <img
          alt=""
          src="/images/tour-paju.jpg"
          className="absolute inset-0 -z-20 size-full object-cover object-[70%_55%]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#071e41]/95 via-[#071e41]/78 to-[#071e41]/30 sm:via-[#071e41]/68 sm:to-transparent" />

        <div className="grid items-end gap-8 lg:grid-cols-[1.28fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold text-amber-200 backdrop-blur-md">
              <UsersRound size={15} />
              JAEMIRO CLUB · 여행 예약 없이 상시 무료 이용
            </span>
            <h2 className="mt-4 text-[clamp(1.65rem,4.5vw,2.75rem)] leading-[1.22] font-extrabold tracking-tight text-white">
              여행이 없는 달에도 총무를 돕는 공간,
              <br />
              출석부터 회비·결산까지 한곳에서
            </h2>
            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
              총무는 매달 반복되는 출석·회비·식비 정산을 통장 연동 걱정 없이 깔끔하게 기록하고,
              회원은 내 납부 상태와 모임 잔액을 투명하게 확인합니다. 여행을 떠날 땐 개별 결제와
              여행여권으로 바로 이어집니다.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                className={
                  action +
                  " min-h-12 cursor-pointer rounded-xl bg-white px-5 text-sm font-extrabold text-navy hover:bg-white/92 sm:text-base"
                }
                onClick={open}
              >
                <Plus size={18} />
                {guest ? "로그인하고 무료로 시작하기" : "무료로 우리 모임 만들기"}
              </button>
              <button
                type="button"
                className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/35 bg-navy/55 px-4 text-sm font-bold text-white backdrop-blur-md transition-colors hover:bg-navy/75 sm:text-base"
                onClick={() =>
                  document.getElementById("club-demo")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                실제 모임 장부 체험하기 <ArrowDown size={18} />
              </button>
            </div>
          </div>

          {/* 4대 핵심 무료 혜택 요약 보드 */}
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-white/20 bg-navy/65 p-4 backdrop-blur-md tabular-nums">
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-[11px] font-semibold text-sky-200">상시 모임방 · 장부</p>
              <p className="mt-1 text-lg font-extrabold text-white sm:text-xl">평생 0원</p>
              <p className="mt-0.5 text-[11px] text-white/75">출석 · 회비 · 정산 기본 무료</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-[11px] font-semibold text-emerald-200">총무 좌석 보류</p>
              <p className="mt-1 text-lg font-extrabold text-emerald-300 sm:text-xl">
                최대 6석 · 24h
              </p>
              <p className="mt-0.5 text-[11px] text-white/75">회원 각자 1석씩 개별 결제</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-[11px] font-semibold text-amber-200">디지털 여행여권</p>
              <p className="mt-1 text-lg font-extrabold text-amber-300 sm:text-xl">
                3 · 6 · 9 · 12곳
              </p>
              <p className="mt-0.5 text-[11px] text-white/75">코스 제안권 · 완주 증서</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-[11px] font-semibold text-white/85">자금 보호 원칙</p>
              <p className="mt-1 text-lg font-extrabold text-white sm:text-xl">100% 분리</p>
              <p className="mt-0.5 text-[11px] text-white/75">모임통장 ≠ 여행사 결제대금</p>
            </div>
          </div>
        </div>
      </section>

      {/* 초대 링크 안내 배너 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-accent/55 px-5 py-4">
        <div className="flex items-start gap-3">
          <Link2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="text-xs leading-relaxed sm:text-sm">
            <strong className="text-foreground">친구·총무에게 초대 링크를 받으셨나요?</strong> 새
            모임을 만들 필요 없이, 카페·밴드·카톡에서 받은 초대 링크를 그대로 열어 별명만 입력하면
            총무 승인 후 내 모임이 열립니다.
          </div>
        </div>
      </div>

      {/* 총무의 월간 3대 반복 업무 해결 */}
      <section>
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            MONTHLY LEADER WORKSPACE
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
            총무님이 매달 단톡방과 엑셀을 오가며 하던 세 가지 일
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            ‘여행을 예약해야만 열리는 부가 메뉴’가 아니라, 비수기 달에도 모임 총무가 매달 쓰는 핵심
            업무 세 가지를 직관적으로 담았습니다.
          </p>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Vote className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                반복 업무 01
              </span>
            </div>
            <h3 className="mt-3.5 text-base font-extrabold text-foreground">
              참석 확인 · 3단계 분리 집계
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              후보 날짜·장소 투표와 확정 공지 읽음 여부를 관리하고,{" "}
              <strong className="text-foreground">‘투표 → 참석 응답 → 당일 출석’</strong>을 구분해
              정확히 집계합니다.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                반복 업무 02
              </span>
            </div>
            <h3 className="mt-3.5 text-base font-extrabold text-foreground">
              회비 수납 상태 명확한 구분
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              회원별 <strong className="text-foreground">완납 · 일부 납부 · 미납</strong> 상태를
              한눈에 표시하며, 기존 모임통장 실제 입금 내역을 총무가 직접 대조해 안전하게
              기록합니다.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <ReceiptText className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                반복 업무 03
              </span>
            </div>
            <h3 className="mt-3.5 text-base font-extrabold text-foreground">
              월 결산 마감 · 개인 대납 식비 분리
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              확인된 공금 입출금만 월별로 마감해 통장 잔액을 맞추고, 친구가 대신 낸 식비는 함께 먹은
              사람끼리 따로 정산해 공금과 섞이지 않습니다.
            </p>
          </div>
        </div>
      </section>

      {/* 실시간 인터랙티브 모임 장부 체험 (ClubPreview) */}
      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
        <ClubPreview />
      </div>

      {/* 여행 연결 시 작동하는 2대 특화 혜택 (좌석 보류 + 디지털 여행여권) */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-navy-foreground">
              <TicketCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              여행 연동 혜택 01 · 총무 좌석 보류
            </span>
            <span className="rounded bg-forest/12 px-2.5 py-0.5 text-xs font-bold text-forest">
              시범 무료 제공
            </span>
          </div>

          <h2 className="mt-3.5 text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
            총무가 먼저 최대 6석을 잡아두고, 결제는 회원이 각자 1석씩
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            일행 의견을 모으는 사이 좌석이 매진될까 봐 총무가 본인 카드로 여러 명 몫을 선결제하던
            부담을 없앴습니다.
          </p>

          <ol className="mt-5 space-y-2.5 tabular-nums">
            <li className="flex items-start gap-3 rounded-xl border border-border/80 bg-secondary/45 p-3.5 text-xs leading-relaxed sm:text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
                1
              </span>
              <span>
                <strong>최대 6석 · 최장 24시간 보류:</strong> 허용된 모임 총무님이 잔여석 범위
                내에서 1회 최대 6석을 무료로 임시 확보합니다.
              </span>
            </li>
            <li className="flex items-start gap-3 rounded-xl border border-border/80 bg-secondary/45 p-3.5 text-xs leading-relaxed sm:text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
                2
              </span>
              <span>
                <strong>승차지 선택 & 1석씩 개별 결제 전환:</strong> 회원이 각자 예약할 때마다 1석씩
                전환되며, 결제 대기 30분 초과 또는 만료 좌석은 위약금 없이 자동 복원됩니다 (D−7 신규
                보류 마감).
              </span>
            </li>
          </ol>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
              <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
              여행 연동 혜택 02 · 디지털 여행여권
            </span>
            <span className="rounded bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">
              왕복 탑승 확인 적립
            </span>
          </div>

          <h2 className="mt-3.5 text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
            다녀올 때마다 도시 스탬프가 쌓이고, 다음 코스를 제안합니다
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            본인 결제와 출발·귀가 탑승이 모두 확인되면 여권에 스탬프가 적립되며, 단계별 완주 혜택을
            시험 운영합니다.
          </p>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 tabular-nums">
            {PASSPORT_STAGES.map((p) => (
              <div
                key={p.stage}
                className="rounded-xl border border-border/85 bg-secondary/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-primary">{p.stage}</span>
                  <Award className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                </div>
                <p className="mt-1 text-sm font-extrabold text-foreground">{p.badge}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 월간 운영 5단계 흐름표 (총무 vs 회원 권한 분리) */}
      <section>
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wider text-primary uppercase">
              ROLE & PERMISSION DESIGN
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
              총무와 일반 회원의 역할 · 권한이 명확히 분리됩니다
            </h2>
          </div>
          <Link
            to="/groups"
            search={{}}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline sm:text-sm"
          >
            모임여행 3대 라인업 보기 <ArrowRight size={15} />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card shadow-soft">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border bg-navy text-navy-foreground">
                <th className="w-44 px-4 py-3.5 font-semibold">운영 단계</th>
                <th className="px-4 py-3.5 font-bold">총무 (모임 운영자)</th>
                <th className="px-4 py-3.5 font-bold">일반 회원 (개별 참가자)</th>
                <th className="w-40 px-4 py-3.5 font-semibold">핵심 원칙</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {MONTHLY_FLOW.map((row) => (
                <tr key={row.step} className="transition-colors hover:bg-secondary/35">
                  <th className="bg-secondary/45 px-4 py-3.5 font-bold text-foreground tabular-nums">
                    <span className="mr-1.5 text-primary">{row.step}.</span>
                    {row.title}
                  </th>
                  <td className="px-4 py-3.5 leading-relaxed text-foreground">{row.leader}</td>
                  <td className="px-4 py-3.5 leading-relaxed text-foreground">{row.member}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-block rounded-md bg-accent px-2 py-1 text-[11px] font-semibold text-accent-foreground">
                      {row.point}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 자금 완전 분리 & 의도적 미도입(Non-Goals) 안심 원칙 + 향후 패스 출시 예고 */}
      <section className="rounded-3xl border border-primary/20 bg-card p-6 shadow-soft sm:p-8">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-navy-foreground">
              <Lock className="h-5 w-5 text-sky-300" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                안심 설계 원칙: 자금 완전 분리 & 의도적으로 도입하지 않은 4가지
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                금융 사고와 개인정보 유출 걱정을 원천 차단하기 위해 모임통장과 여행사 결제를 장부
                단계부터 완전히 분리했습니다.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg bg-forest/10 px-3 py-1.5 text-xs font-bold text-forest md:self-auto">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            계좌번호 · 인증정보 기재 금지
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {NON_GOALS.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-border/85 bg-secondary/40 p-4"
            >
              <p className="flex items-center gap-1.5 text-xs font-bold text-foreground sm:text-sm">
                <ShieldAlert className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {item.title}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-dashed border-border bg-secondary/25 px-4 py-3.5 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p className="flex items-start gap-2 leading-relaxed sm:items-center">
            <BookOpenCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary sm:mt-0"
              aria-hidden="true"
            />
            <span>
              <strong className="text-foreground">향후 패스 출시 예정 안내:</strong> 모임 개설과
              회비·일정 기본 기능은 계속 무료로 유지되며, 향후 정기 노선 공급 확대 시 선예약 혜택과
              실물 여행여권이 포함된 <strong>단짝패스(1~2인·90일)</strong> 및{" "}
              <strong>모임패스(3~6인·180일)</strong>가 자동 갱신 없는 시즌권으로 추가될 예정입니다.
            </span>
          </p>
          <span className="shrink-0 self-start rounded bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground sm:self-auto">
            COMING SOON
          </span>
        </div>
      </section>

      {/* 커뮤니티 · 사진첩 · 여행여권 포토 쇼케이스 */}
      {guest && (
        <section>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            COMMUNITY & ARCHIVE
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
            함께 떠날 동네 모임을 찾고, 우리만의 추억도 안전하게 남겨요
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {COMMUNITY_CARDS.map((card) => (
              <article
                key={card.title}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft"
              >
                <img
                  alt=""
                  loading="lazy"
                  width="900"
                  height="600"
                  className="aspect-[3/2] w-full object-cover"
                  src={`/images/club-${card.image}.webp`}
                />
                <div className="p-5">
                  <span className="text-[10px] font-bold tracking-wider text-primary uppercase">
                    {card.tag}
                  </span>
                  <h3 className="mt-1 text-base font-extrabold text-foreground">{card.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {card.body}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 자주 묻는 질문 (FAQ) */}
      <section>
        <p className="text-xs font-bold tracking-wider text-primary uppercase">FAQ</p>
        <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
          재미로클럽 자주 묻는 질문
        </h2>
        <div className="mt-4 rounded-2xl border border-border bg-card px-5 py-2 shadow-soft sm:px-6">
          <Accordion type="single" collapsible className="w-full">
            {CLUB_FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`club-faq-${idx}`}>
                <AccordionTrigger className="py-4 text-left text-sm font-bold text-foreground hover:no-underline sm:text-base">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* 총무 좌석보류 시범 체험 & 도입 상담 신청 콘솔 */}
      <section id="club-inquiry" className="scroll-mt-24">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-lift">
          <div className="bg-navy px-6 py-5 text-navy-foreground sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                CLUB LEADER CONCIERGE
              </span>
              <span className="rounded bg-white/12 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                가입비 · 월 회비 0원
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              바로 모임방을 열거나, 총무 좌석 보류(6석·24h) 체험을 신청하세요
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-navy-foreground/80 sm:text-sm">
              상단 로그인 버튼으로 즉시 무료 모임방을 개설하실 수 있으며, 총무 전용 좌석 보류
              권한이나 기존 밴드·카페 모임 연동 안내가 필요하시면 아래 신청서를 작성해 주세요.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {submitted ? (
              <InquirySuccessCard
                inquiry={submitted}
                nextStepNotice="작성하신 모임 정보를 바탕으로 상시 모임방 활용 가이드와 총무 전용 좌석 보류(최대 6석·24h) 시범 적용 절차를 안내드립니다."
                onReset={() => setSubmitted(null)}
              />
            ) : (
              <form onSubmit={submitClubTrial} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="cl-name">모임 이름 *</Label>
                    <Input
                      id="cl-name"
                      className="mt-1.5"
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      placeholder="예: 송내 화요 걷기모임 / 82동기 친목회"
                      maxLength={50}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cl-size">활동 회원 규모</Label>
                    <select
                      id="cl-size"
                      value={memberCount}
                      onChange={(e) => setMemberCount(e.target.value)}
                      className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                    >
                      <option value="2~4명">2~4명 소규모 동행</option>
                      <option value="5~10명">5~10명 소모임 (합승 최적)</option>
                      <option value="11~15명">11~15명 중규모 모임</option>
                      <option value="16명 이상 (합승·프라이빗 병행)">
                        16명 이상 (합승·프라이빗 병행)
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label>활용하고 싶은 기능 (복수 선택)</Label>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {FEATURE_OPTIONS.map((feat) => {
                      const checked = selectedFeatures.includes(feat);
                      return (
                        <label
                          key={feat}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-secondary/35 px-3.5 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary/65 sm:text-sm"
                        >
                          <Checkbox checked={checked} onCheckedChange={() => toggleFeature(feat)} />
                          <span>{feat}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="cl-leader">총무님 성함(또는 별명) *</Label>
                    <Input
                      id="cl-leader"
                      className="mt-1.5"
                      value={leaderName}
                      onChange={(e) => setLeaderName(e.target.value)}
                      placeholder="이총무"
                      maxLength={30}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="cl-phone">연락처 *</Label>
                    <Input
                      id="cl-phone"
                      className="mt-1.5 tabular-nums"
                      value={leaderPhone}
                      onChange={(e) => setLeaderPhone(e.target.value)}
                      placeholder="010-1234-5678"
                      inputMode="tel"
                      maxLength={20}
                      required
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-border/80 bg-secondary/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Check className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    안심 약정:
                  </span>{" "}
                  카드 등록이나 자동 과금이 전혀 없으며, 로그인 후 즉시 모임방을 직접 개설하실 수도
                  있습니다.
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <Button type="submit" size="lg" className="w-full gap-1.5">
                    <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
                    총무 체험 · 좌석보류 신청서 생성
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={open}
                    className="w-full gap-1.5"
                  >
                    <Plus className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
                    {guest ? "바로 로그인하고 모임방 만들기" : "바로 새 모임방 만들기"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
