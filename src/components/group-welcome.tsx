import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Bus,
  BusFront,
  CalendarCheck,
  Camera,
  Check,
  CheckCircle2,
  CircleUserRound,
  Clock,
  Coffee,
  Compass,
  FileCheck2,
  HeartHandshake,
  Link2,
  MapPin,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Stamp,
  TicketCheck,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { GroupAccount } from "./group-account";
import { GroupQuestions } from "./group-guide";
import { InquirySuccessCard } from "./inquiry-success-card";
import { TourCard } from "./tour-card";
import { toursQuery } from "@/lib/tours";
import { canBookTour } from "@/lib/booking-window";
import { isSampleTour } from "@/lib/sample-tours";
import {
  formatInquirySummary,
  makeInquiryCode,
  saveInquiryRecord,
  type SavedInquiry,
} from "@/lib/jaemiro-inquiries";
import { cn } from "@/lib/utils";

type ApplyTab = "private" | "jaemiro" | "social";

const START_STEPS = [
  {
    icon: UsersRound,
    title: "모임 만들기",
    text: "한 분이 무료로 모임방과 별명을 만들면 자동으로 총무가 됩니다.",
  },
  {
    icon: Link2,
    title: "초대 링크 공유",
    text: "카톡·밴드로 초대 링크를 보내고 들어온 일행의 참여를 승인합니다.",
  },
  {
    icon: CalendarCheck,
    title: "후보 날짜 투표",
    text: "결제 없이 각자 가능한 날짜와 희망 승차지(부평·송내)를 먼저 고릅니다.",
  },
  {
    icon: TicketCheck,
    title: "회원별 개별 결제",
    text: "출발일이 확정되면 총무 수금 없이 각자 본인 자리만 예약·취소합니다.",
  },
] as const;

const GUNSAN_TIMELINE = [
  {
    time: "06:00 · 06:30",
    title: "인천 부평구청역권(06:00) · 부천 송내역 남부권(06:30) 승차",
    note: "명단 확인 및 생수·간식 배부 후 정시 출발",
  },
  {
    time: "06:40 ~ 10:40",
    title: "남행 이동 · 휴게소 2회 여유 정차",
    note: "매송·대천 권역 휴식 및 차량 복귀 시각 안내",
  },
  {
    time: "11:00 ~ 12:00",
    title: "군산근대역사박물관 실내 전시 관람",
    note: "통합 관람권 포함 · 동절기 한파에도 쾌적한 실내 관람",
  },
  {
    time: "12:00 ~ 13:30",
    title: "군산 원도심 일행별 자율 중식 · 자유 산책",
    note: "대형 단체식당 강제 없이 우리 모임끼리 식당·카페 선택",
  },
  {
    time: "13:30 ~ 14:00",
    title: "초원사진관 희망 팀 기념 촬영 지원",
    note: "10분×3차례 분할 진행 · 비희망 팀은 실내 쉼터·차기 집결지 안내",
  },
  {
    time: "14:00 ~ 15:40",
    title: "근대건축관 관람 및 귀가 차량 탑승",
    note: "도보 동선 안내 및 전원 귀가 승차 확인",
  },
  {
    time: "15:40 ~ 저녁",
    title: "여행여권 스탬프 확인 · 차기 여행지 투표 · 순차 하차",
    note: "가평·공주 등 다음 후보지 투표 후 송내역 → 부평구청역 하차",
  },
] as const;

const SOCIAL_STEPS = [
  {
    step: "STEP 1 · 승차/이동",
    title: "차내 전체 자기소개 생략",
    desc: "승차 시 별명(닉네임)과 동행 여부만 조용히 확인하며, 남행 휴게소 정차 시 첫 식사 조를 안내합니다.",
  },
  {
    step: "STEP 2 · 조별 중식",
    title: "잣고을시장 4~5인 소규모 식사",
    desc: "1~2인 여행자의 식사 어색함을 덜어주되, 혼자 식사하거나 2인 동행끼리 따로 드시는 선택도 존중합니다.",
  },
  {
    step: "STEP 3 · 카페 교류",
    title: "음료·사진 토크 & 1회 조 변경",
    desc: "가벼운 사진·여행 이야기를 나누며 희망자에 한해 카페 구간 1회 조 변경과 대화 건너뛰기를 허용합니다.",
  },
  {
    step: "STEP 4 · 정원/복귀",
    title: "아침고요수목원 자율 속도 관람",
    desc: "조별 산책과 개인 자유 관람 중 원하는 리듬을 선택합니다. 귀가 후 기존 모임방 강제 편입이 없습니다.",
  },
] as const;

const PRIVATE_STEPS = [
  {
    step: "01. 문의 접수",
    owner: "전담 이사",
    desc: "후보일 2개, 최소·최대 인원, 지정 승차지, 귀가 마감 시각, 필수 방문지·식사·보행 조건을 확인합니다.",
  },
  {
    step: "02. 운영 조건 점검",
    owner: "배차·현장팀",
    desc: "차량·기사 일정, 경유·대기·주차 여건 및 방문 시설의 단체 동시 수용 가능 여부를 사전 점검합니다.",
  },
  {
    step: "03. 1차 제안 회신",
    owner: "1영업일 이내",
    desc: "필수 정보 접수 후 1영업일 이내 기준 인원, 포함 항목, 인원 변동 조건이 담긴 맞춤 제안서를 드립니다.",
  },
  {
    step: "04. 공식 계약 · 증빙",
    owner: "여행사 정식 계약",
    desc: "수납·취소 규정을 합의하고 정식 여행사 명의 계약 및 교회·기관·기업용 정산 증빙을 발행합니다.",
  },
  {
    step: "05. 현장 역할 분리",
    owner: "인솔자 동행",
    desc: "단체 총무는 내부 행사에 집중하고 인솔자는 이동·안전·인원 관리를 전담합니다. 운행 3일 내 정산을 대조합니다.",
  },
] as const;

const COMPARISON_ROWS = [
  {
    label: "핵심 가치",
    jaemiro: "단독 대절 부담 없는 소모임 합승 & 현지 일행 자유시간",
    social: "1~2인 식사 어색함 해소 & 개인 관람 속도·심리적 안전 보장",
    privateGroup: "출발지·귀가 마감 시각·자체 행사를 단체가 100% 독립 결정",
  },
  {
    label: "추천 규모 · 대상",
    jaemiro: "2~10인 소모임 (친목회 · 출사 · 걷기 · 역사 · 미식 모임)",
    social: "20~30대 성인 1~2인 개별 참가자 (취미 · 산책 · 사진)",
    privateGroup: "교회 · 동창회 · 기업 · 동호회 (16~26명 권장, 소규모 상담 가능)",
  },
  {
    label: "차량 · 좌석 운영",
    jaemiro: "28인승 쾌적 차량 (인솔자 제외 유료 27석 · 일행 배려 탑승)",
    social: "28인승 · 운행 중 좌석 이동 금지 및 첫 식사 조 사전 배정",
    privateGroup: "우리 단체 전용 단독 차량 · 희망 지정 승차지 운행",
  },
  {
    label: "현지 식사 · 활동",
    jaemiro: "원도심 일행별 자율 중식 · 희망 팀 기념 촬영 분할 지원",
    social: "4~5인 소그룹 중식(혼밥 허용) · 정원 조별/개인 관람 선택",
    privateGroup: "단체 요구 조건에 맞춘 식당 · 자체 행사 프로그램 협의",
  },
  {
    label: "신청 · 정산 방식",
    jaemiro: "총무 1차 제안 → 회원 각자 내 모임에서 개별 신청·결제·취소",
    social: "참가자 본인 직접 확인 · 개별 신청 및 매너 원칙 동의",
    privateGroup: "단체 담당자 일괄 협의 → 여행사 정식 대표 계약 · 정산 증빙",
  },
  {
    label: "운영 보호 원칙",
    jaemiro: "출발 음주·임의 정차 모임 제한 / 맞춤 일정은 프라이빗 전환",
    social: "소개팅·성비 보장 배제 / 동의 없는 연락처·촬영 엄격 금지",
    privateGroup: "동일 코스 일반 합류가 유리할 경우 두 방식 투명 비교 안내",
  },
] as const;

function TripExample({ onOpenLogin }: { onOpenLogin: () => void }) {
  const [days, setDays] = useState([true, false]);
  const [pickup, setPickup] = useState("부평구청역 (06:00)");

  return (
    <section id="try-trip" className="scroll-mt-24">
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="grid lg:grid-cols-[1.08fr_1fr]">
          {/* 좌측: 군산 대표 코스 스토리 & 타임라인 */}
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-navy-foreground">
                TRACK 01 대표 코스 · 재미로 투어
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-primary">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                로그인 없이 투표 체험
              </span>
            </div>

            <h2 className="mt-3.5 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              『군산에서 친구와 남기는 새해 사진 한 장』
            </h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              인천 부평구청역권 · 부천 송내역 남부권 출발 (28인승 · 유료 27석)
            </p>

            <ol className="mt-5 space-y-2.5 border-l-2 border-primary/30 pl-4 tabular-nums">
              {GUNSAN_TIMELINE.map((item) => (
                <li key={item.time} className="relative">
                  <span
                    className="absolute -left-[1.3rem] top-1.5 h-2 w-2 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <p className="text-[11px] font-bold text-primary">{item.time}</p>
                  <p className="text-xs font-bold text-foreground sm:text-sm">{item.title}</p>
                  <p className="text-[11px] text-muted-foreground">{item.note}</p>
                </li>
              ))}
            </ol>

            <p className="mt-4 rounded-xl bg-secondary/70 p-3.5 text-xs leading-relaxed text-muted-foreground">
              출발 3일 전(D−3) 16시 기준 최소 인원 충족 여부를 투명하게 판정하며, 미달 시 임의 날짜
              변경 없이 결제 금액을 100% 전액 환불합니다.
            </p>
          </div>

          {/* 우측: 인터랙티브 날짜·승차지 투표 시뮬레이터 */}
          <div className="flex flex-col justify-between border-t border-border bg-secondary/35 p-6 sm:p-8 lg:border-t-0 lg:border-l">
            <div>
              <span className="text-xs font-bold tracking-wider text-primary uppercase">
                INTERACTIVE POLL PREVIEW
              </span>
              <h3 className="mt-1 text-lg font-extrabold text-foreground sm:text-xl">
                우리 모임 날짜 고르기, 이렇게 간편해요
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                친구 세 명이 먼저 응답한 예시 화면입니다. 가능한 토요일을 모두 눌러 보세요
                (연습용이라 실제 예약이나 결제가 되지 않습니다).
              </p>

              <div className="mt-5 space-y-2.5 tabular-nums">
                {["2027년 1월 23일 (토)", "2027년 1월 30일 (토)"].map((day, i) => (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={days[i]}
                    onClick={() => setDays(days.map((v, j) => (i === j ? !v : v)))}
                    className={cn(
                      "flex min-h-15 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 bg-card px-4 py-3 text-left text-sm font-bold transition-colors sm:text-base",
                      days[i]
                        ? "border-primary bg-accent/70 text-primary"
                        : "border-border text-foreground hover:bg-secondary",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "grid size-6 place-items-center rounded-md border-2 transition-colors",
                          days[i]
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/40 bg-card",
                        )}
                      >
                        {days[i] && <Check size={16} />}
                      </span>
                      {day}
                    </span>
                    <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-extrabold text-foreground shadow-2xs">
                      {3 - i + Number(days[i])}명 가능
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <Label htmlFor="preview-pickup" className="text-xs font-bold sm:text-sm">
                  내 희망 승차 거점 선택
                </Label>
                <select
                  id="preview-pickup"
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  className="mt-1.5 flex h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm font-semibold text-foreground"
                >
                  <option value="부평구청역 (06:00)">인천 부평구청역권 (06:00 집결)</option>
                  <option value="송내역 남부 (06:30)">부천 송내역 남부권 (06:30 집결)</option>
                  <option value="미정">아직 미정 (추후 선택)</option>
                </select>
              </div>

              <div
                role="status"
                className="mt-4 rounded-xl border border-primary/20 bg-card p-4 text-xs leading-relaxed font-semibold text-foreground sm:text-sm"
              >
                {days[0] && days[1]
                  ? "양일 모두 가능으로 응답했어요! 1월 23일(토)에는 일행 4명 전원이 함께 출발할 수 있습니다."
                  : days[0]
                    ? "1월 23일(토)에는 나까지 일행 4명 모두 함께 갈 수 있어요!"
                    : days[1]
                      ? "1월 30일(토)에는 나까지 3명이 갈 수 있어요."
                      : "가능한 토요일을 누르면 우리 모임 참석 가능 인원이 실시간 집계됩니다."}{" "}
                {pickup !== "미정" && <span className="text-primary">({pickup} 탑승 희망)</span>}
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-4">
              <Button type="button" size="lg" onClick={onOpenLogin} className="w-full gap-1.5">
                우리 모임방 만들고 실제 투표 링크 받기
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                초대 링크를 받으신 일행은 새 모임을 만들지 않고 받은 링크에서 바로 투표합니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Departures() {
  const q = useQuery(toursQuery);
  const available = (q.data ?? []).filter((t) => !isSampleTour(t.id) && canBookTour(t));
  const groupTours = available.filter((t) => t.group_managed);
  if (!q.isPending && !q.isError && !groupTours.length) return null;
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">OPEN DEPARTURES</p>
          <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">현재 열린 모임여행 판매 일정</h2>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
          to="/tours"
          search={{ q: "", theme: "", date: "", price: "all" }}
        >
          전체 투어 보기 <ArrowRight size={16} />
        </Link>
      </div>
      {q.isPending ? (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          여행 일정을 확인하고 있어요…
        </p>
      ) : q.isError ? (
        <button
          type="button"
          className="mt-3 min-h-11 text-sm font-bold text-primary"
          onClick={() => void q.refetch()}
        >
          일정을 불러오지 못했어요. 다시 시도하기
        </button>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-muted-foreground">
            카드를 누르면 요금과 상세 코스를 볼 수 있으며, 모임 단위 참여는 내 모임방에서 진행해
            주세요.
          </p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groupTours.slice(0, 3).map((t) => (
              <TourCard key={t.id} tour={t} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function GroupWelcome({ login }: { login: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ApplyTab>("private");
  const [submitted, setSubmitted] = useState<SavedInquiry | null>(null);

  // 프라이빗 단체 견적 상태
  const [orgName, setOrgName] = useState("");
  const [dateChoice1, setDateChoice1] = useState("");
  const [dateChoice2, setDateChoice2] = useState("");
  const [headcountRange, setHeadcountRange] = useState("20~26명");
  const [departAndReturn, setDepartAndReturn] = useState("");
  const [privateConditions, setPrivateConditions] = useState("");
  const [managerName, setManagerName] = useState("");
  const [managerPhone, setManagerPhone] = useState("");

  // 소모임 합승 제휴·수요조사 상태
  const [groupName, setGroupName] = useState("");
  const [teamSize, setTeamSize] = useState("5~7명");
  const [preferredDate, setPreferredDate] = useState("2027.01.23(토) · 01.30(토) 양일 모두 가능");
  const [boardingArea, setBoardingArea] = useState("인천 부평구청역권 (06:00)");
  const [leaderName, setLeaderName] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [groupNote, setGroupNote] = useState("");

  // 소셜트립 사전 오픈 알림 상태
  const [socialSeats, setSocialSeats] = useState("1인 혼자 참여");
  const [socialStyle, setSocialStyle] = useState("점심 동행 + 정원은 내 속도로 자유 관람");
  const [nickname, setNickname] = useState("");
  const [ageBand, setAgeBand] = useState("30대");
  const [socialPhone, setSocialPhone] = useState("");

  function jumpToInquiry(tab: ApplyTab) {
    setActiveTab(tab);
    setSubmitted(null);
    document.getElementById("group-inquiry")?.scrollIntoView({ behavior: "smooth" });
  }

  async function finalizeSubmission(entry: SavedInquiry) {
    saveInquiryRecord(entry);
    setSubmitted(entry);
    try {
      await navigator.clipboard.writeText(entry.summaryText);
      toast.success("접수가 보관되고 요약서가 클립보드에 복사되었습니다.");
    } catch {
      toast.success("접수 요약서가 생성되었습니다.");
    }
  }

  function submitPrivate(e: React.FormEvent) {
    e.preventDefault();
    if (!orgName.trim() || !dateChoice1.trim() || !managerName.trim() || !managerPhone.trim()) {
      toast.error("단체명, 1순위 희망일, 담당자 성함과 연락처를 입력해 주세요.");
      return;
    }
    const code = makeInquiryCode("PRV");
    const kindLabel = "프라이빗 단체 전용 맞춤 견적 문의";
    const summaryText = formatInquirySummary({
      code,
      kindLabel,
      fields: [
        { label: "단체 / 기관명", value: orgName },
        { label: "희망 후보일 1순위", value: dateChoice1 },
        { label: "희망 후보일 2순위", value: dateChoice2 || "미정 (협의 가능)" },
        { label: "예상 최소~최대 인원", value: headcountRange },
        { label: "희망 승차지 · 귀가 마감 시각", value: departAndReturn },
        { label: "희망 목적지 · 식사 · 보행 조건", value: privateConditions },
        { label: "담당자", value: managerName },
        { label: "연락처", value: managerPhone },
      ],
    });
    void finalizeSubmission({
      id: code,
      kind: "private_group",
      kindLabel,
      title: `${orgName.trim()} (${headcountRange})`,
      contactName: managerName.trim(),
      phone: managerPhone.trim(),
      summaryText,
      createdAt: new Date().toISOString(),
    });
  }

  function submitJaemiro(e: React.FormEvent) {
    e.preventDefault();
    if (!groupName.trim() || !leaderName.trim() || !leaderPhone.trim()) {
      toast.error("모임명, 총무/제안자 성함(별명), 연락처를 입력해 주세요.");
      return;
    }
    const code = makeInquiryCode("GRP");
    const kindLabel = "소모임 합승(재미로 투어) 사전 수요조사";
    const summaryText = formatInquirySummary({
      code,
      kindLabel,
      fields: [
        { label: "모임명 / 성격", value: groupName },
        { label: "예상 동행 인원", value: teamSize },
        { label: "희망 출발 후보일", value: preferredDate },
        { label: "희망 승차 거점", value: boardingArea },
        { label: "총무/제안자", value: leaderName },
        { label: "연락처", value: leaderPhone },
        { label: "보행 배려 · 메모", value: groupNote },
      ],
    });
    void finalizeSubmission({
      id: code,
      kind: "jaemiro_tour",
      kindLabel,
      title: `${groupName.trim()} (${teamSize})`,
      contactName: leaderName.trim(),
      phone: leaderPhone.trim(),
      summaryText,
      createdAt: new Date().toISOString(),
    });
  }

  function submitSocial(e: React.FormEvent) {
    e.preventDefault();
    if (!nickname.trim() || !socialPhone.trim()) {
      toast.error("현장에서 사용할 별명(닉네임)과 연락처를 입력해 주세요.");
      return;
    }
    const code = makeInquiryCode("SOC");
    const kindLabel = "소셜트립(1~2인 교류형) 사전 오픈 알림 신청";
    const summaryText = formatInquirySummary({
      code,
      kindLabel,
      fields: [
        { label: "관심 트랙", value: "2월 가평 소셜트립 (잣고을시장 · 카페 · 아침고요수목원)" },
        { label: "참여 형태", value: socialSeats },
        { label: "선호 교류 · 관람 방식", value: socialStyle },
        { label: "별명 (닉네임)", value: nickname },
        { label: "연령대", value: ageBand },
        { label: "연락처", value: socialPhone },
      ],
    });
    void finalizeSubmission({
      id: code,
      kind: "social_trip",
      kindLabel,
      title: `소셜트립 사전신청 · ${nickname.trim()} (${socialSeats})`,
      contactName: nickname.trim(),
      phone: socialPhone.trim(),
      summaryText,
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-2 pb-28 leading-relaxed break-keep sm:px-6 md:pt-6">
      {/* 모바일 상단 바 + 데스크톱 헤더 우측 로그인 슬롯 연동 */}
      <div className="flex min-h-14 items-center justify-between md:contents">
        <h1 className="flex items-center gap-2 text-lg font-extrabold md:sr-only">
          <BusFront className="h-5 w-5 text-primary" />
          모임여행
        </h1>
        <GroupAccount>
          <button
            type="button"
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap text-sm font-bold text-primary md:rounded-full md:bg-primary md:px-3.5 md:text-primary-foreground"
            onClick={() => setOpen(true)}
          >
            <CircleUserRound size={18} className="md:hidden lg:block" />내 모임 로그인
          </button>
        </GroupAccount>
      </div>

      {/* 히어로: 아너드투어 스타일의 브랜드 스토리텔링 & 3대 트랙 요약 보드 */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-5 py-8 text-white shadow-lift sm:px-10 sm:py-12">
        <img
          alt=""
          src="/images/hero-bus.jpg"
          className="absolute inset-0 -z-20 size-full object-cover object-[70%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#071e41]/94 via-[#071e41]/72 to-[#071e41]/25 sm:via-[#071e41]/62 sm:to-transparent" />

        <div className="grid items-end gap-8 lg:grid-cols-[1.28fr_1fr]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold text-sky-200 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              JAEMIRO GROUP PORTFOLIO · 인천·부천 출발 모임 컨시어지
            </span>
            <h2 className="mt-3.5 text-[clamp(1.65rem,4.5vw,2.75rem)] leading-[1.22] font-extrabold tracking-tight">
              차량 대절 부담은 덜고,
              <br />
              현지에선 우리 일행끼리 자유롭게
            </h2>
            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
              2~10인 소모임이 28인승 버스를 합리적으로 나눠 타는 합승 투어부터, 1~2인 느슨한 교류의
              소셜트립, 우리 단체만의 단독 프라이빗 버스까지. 총무의 수금·환불 고충은 재미로여행이
              대신합니다.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <button
                type="button"
                className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-navy shadow-soft transition-colors hover:bg-white/92 sm:text-base"
                onClick={() => setOpen(true)}
              >
                무료로 모임방 만들기 <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/40 bg-navy/55 px-4 text-sm font-bold text-white backdrop-blur-md transition-colors hover:bg-navy/75 sm:text-base"
                onClick={() =>
                  document.getElementById("try-trip")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                군산 날짜 투표 체험 <ArrowDown size={18} />
              </button>
            </div>
          </div>

          {/* 우측 3대 모임여행 라인업 퀵 카드 */}
          <div className="space-y-2 rounded-2xl border border-white/20 bg-navy/65 p-4 backdrop-blur-md">
            <p className="text-[11px] font-bold tracking-wider text-sky-200 uppercase">
              동행 규모별 3대 라인업 바로가기
            </p>
            <button
              type="button"
              onClick={() =>
                document.getElementById("try-trip")?.scrollIntoView({ behavior: "smooth" })
              }
              className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-left transition-colors hover:bg-white/18"
            >
              <div>
                <p className="text-xs font-bold text-white sm:text-sm">
                  01 · 재미로 투어 (2~10인 소모임 합승)
                </p>
                <p className="text-[11px] text-white/75">
                  이동은 합승 · 점심과 관람은 일행 자유시간
                </p>
              </div>
              <span className="shrink-0 rounded bg-sky-400/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                1월 군산
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                document.getElementById("track-social")?.scrollIntoView({ behavior: "smooth" })
              }
              className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-left transition-colors hover:bg-white/18"
            >
              <div>
                <p className="text-xs font-bold text-white sm:text-sm">
                  02 · 소셜트립 (1~2인 교류형)
                </p>
                <p className="text-[11px] text-white/75">
                  자기소개 없는 점심 동행 · 자율 속도 정원 산책
                </p>
              </div>
              <span className="shrink-0 rounded bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                2월 가평
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                document.getElementById("track-private")?.scrollIntoView({ behavior: "smooth" })
              }
              className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-left transition-colors hover:bg-white/18"
            >
              <div>
                <p className="text-xs font-bold text-white sm:text-sm">
                  03 · 프라이빗 (16~26명 단체 단독)
                </p>
                <p className="text-[11px] text-white/75">
                  교회·동창회·기업 · 출발지·귀가·일정 맞춤
                </p>
              </div>
              <span className="shrink-0 rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                1영업일 제안
              </span>
            </button>
          </div>
        </div>
      </section>

      <div className="mt-10 space-y-12 sm:mt-14 sm:space-y-16">
        {/* 아너드 스타일 3대 브랜드 약속 */}
        <section>
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-wider text-primary uppercase">
              OUR PHILOSOPHY
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
              기존 단체 관광에서 가장 불편했던 세 가지를 바꿨습니다
            </h2>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Bus className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 text-base font-extrabold text-foreground">
                28인승 여유 이동 · 단체식당 강제 없음
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                인솔자석 제외 유료 27석으로 쾌적하게 이동하며, 현지 점심은 대형 단체식당 대신 원도심
                일대에서 우리 일행끼리 원하는 맛집과 카페를 자유롭게 즐깁니다.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 text-base font-extrabold text-foreground">
                총무 일괄 수금 0건 · 개별 예약/환불
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                기존 모임명과 단톡방·밴드는 그대로 유지하세요. 출발일이 정해지면 회원 각자가
                승차지를 골라 개별 결제·취소하므로 총무님이 돈을 걷거나 정산할 일이 없습니다.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-3.5 text-base font-extrabold text-foreground">
                동일 목적지도 트랙별 완전 분리 운영
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                같은 지역을 가더라도 일행 중심의 ‘자유 관람형(재미로 투어)’과 1~2인
                ‘교류형(소셜트립)’은 모집 공지·탑승 명단·현장 진행을 처음부터 섞지 않고 분리합니다.
              </p>
            </div>
          </div>
        </section>

        {/* 모임 시작 4단계 */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                HOW IT WORKS
              </p>
              <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
                소모임 합승 투어는 4단계로 가볍게 시작해요
              </h2>
            </div>
            <Link
              to="/club"
              search={{}}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              평소 출석·회비 관리는 재미로클럽에서 <ArrowRight size={16} />
            </Link>
          </div>

          <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {START_STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary">
                    <Icon size={22} />
                  </span>
                  <span className="text-xs font-extrabold text-primary tabular-nums">
                    STEP 0{i + 1}
                  </span>
                </div>
                <h3 className="mt-3.5 text-base font-extrabold text-foreground">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 군산 대표 코스 + 인터랙티브 투표 체험 */}
        <TripExample onOpenLogin={() => setOpen(true)} />

        {/* 현재 열린 판매 일정 */}
        <Departures />

        {/* TRACK 02: 소셜트립 심층 소개 */}
        <section id="track-social" className="scroll-mt-24">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-forest px-2.5 py-1 text-xs font-semibold text-forest-foreground">
                    TRACK 02 · 소셜트립 (교류형 · 2월 후보)
                  </span>
                  <span className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                    20~30대 성인 1~2인 전용 · 별도 모집
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  “혼자 신청해도 어색하지 않은 점심 동행, 저녁에는 내 속도로 걷는 정원”
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  억지 친목이나 소개팅 분위기 없이 1~2인 여행자의 식사 어색함만 기분 좋게
                  덜어드립니다. 버스 전체 자기소개 생략부터 조 변경·혼밥 허용까지 심리적 안전장치를
                  최우선으로 설계했습니다.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => jumpToInquiry("social")}
                className="shrink-0 gap-1.5"
              >
                가평 소셜트립 오픈 알림 신청
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {SOCIAL_STEPS.map((s) => (
                <div
                  key={s.step}
                  className="rounded-xl border border-border/85 bg-secondary/40 p-4"
                >
                  <p className="text-[11px] font-bold tracking-wide text-primary uppercase tabular-nums">
                    {s.step}
                  </p>
                  <h3 className="mt-1.5 text-sm font-bold text-foreground">{s.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-3 rounded-xl border border-primary/15 bg-accent/45 p-4 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-foreground">
                  <strong>2인 동행 조 배치 사전 확인:</strong> 친구·연인과 둘이 신청 시 같은 식사 조
                  배치를 원하시는지 사전에 확인해 반영합니다.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <Coffee className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-foreground">
                  <strong>소개팅·성비 보장 배제:</strong> 남녀 성비 맞춤이나 만남 주선을 표방하지
                  않으며, 오롯이 계절 풍경과 식사 동행에 집중합니다.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <HeartHandshake
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <p className="text-xs leading-relaxed text-foreground">
                  <strong>개별 동의 원칙:</strong> 운행 중 차내 좌석 이동은 금지되며, 연락처 교환과
                  촬영은 상호 동의 하에만 가능합니다.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* TRACK 03: 프라이빗 단체 전용 맞춤 운영 */}
        <section id="track-private" className="scroll-mt-24">
          <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
                    TRACK 03 · 프라이빗 (단체 전용 맞춤)
                  </span>
                  <span className="rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                    교회 · 동창회 · 기업 · 동호회 (16~26명 권장)
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  “한 단체가 차량 전체 · 출발지 · 귀가 마감 시각 · 자체 일정을 직접 결정”
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  지정 승차지와 귀가 마감 시각 엄수, 단체 자체 프로그램 독립성이 필요할 때
                  제안합니다. 일반 합승 투어가 더 유리한 소규모 문의는 두 방식의 장단점을 투명하게
                  비교해 드립니다.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => jumpToInquiry("private")}
                className="shrink-0 gap-1.5"
              >
                <Building2 className="h-4 w-4" aria-hidden="true" />
                1영업일 맞춤 제안서 요청
              </Button>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {PRIVATE_STEPS.map((p) => (
                <div
                  key={p.step}
                  className="rounded-xl border border-border/85 bg-secondary/35 p-4"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-primary tabular-nums">
                      {p.step}
                    </span>
                    <span className="rounded bg-card px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {p.owner}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3대 상품 한눈에 비교 매트릭스 */}
        <section>
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-wider text-primary uppercase">
                PORTFOLIO MATRIX
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                3대 모임여행 운영 방식 한눈에 비교
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              동행 규모와 일정 통제 니즈에 따라 가장 편안한 트랙을 선택하세요
            </p>
          </div>

          <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card shadow-soft">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-navy text-navy-foreground">
                  <th className="w-36 px-4 py-3.5 font-semibold">비교 기준</th>
                  <th className="px-4 py-3.5 font-bold">재미로 투어 (합승형)</th>
                  <th className="px-4 py-3.5 font-bold">소셜트립 (교류형)</th>
                  <th className="px-4 py-3.5 font-bold">프라이빗 (단체 전용형)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label} className="transition-colors hover:bg-secondary/35">
                    <th className="bg-secondary/45 px-4 py-3.5 font-bold text-foreground">
                      {row.label}
                    </th>
                    <td className="px-4 py-3.5 leading-relaxed text-foreground">{row.jaemiro}</td>
                    <td className="px-4 py-3.5 leading-relaxed text-foreground">{row.social}</td>
                    <td className="px-4 py-3.5 leading-relaxed text-foreground">
                      {row.privateGroup}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 앱 내 맞춤 상담 · 수요조사 · 오픈 알림 신청 콘솔 */}
        <section id="group-inquiry" className="scroll-mt-24">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-lift">
            <div className="bg-navy px-6 py-5 text-navy-foreground sm:px-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  GROUP CONCIERGE DESK
                </span>
                <span className="rounded bg-white/12 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  결제 없는 사전 문의 · 맞춤 제안
                </span>
              </div>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                프라이빗 맞춤 견적 · 모임 사전 수요조사 접수
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-navy-foreground/80 sm:text-sm">
                로그인 없이 희망 일정과 조건을 작성해 요약서를 복사하거나 담당자에게 바로 이메일로
                전송하실 수 있습니다.
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <div
                role="tablist"
                aria-label="모임여행 상담 유형"
                className="grid grid-cols-1 gap-2 rounded-xl bg-secondary/70 p-1.5 sm:grid-cols-3"
              >
                {(
                  [
                    {
                      id: "private",
                      title: "01. 프라이빗 단체 견적",
                      sub: "단독 차량 · 1영업일 제안서",
                    },
                    {
                      id: "jaemiro",
                      title: "02. 소모임 합승 수요조사",
                      sub: "2~10인 · 밴드/카페 제휴·참여",
                    },
                    {
                      id: "social",
                      title: "03. 소셜트립 오픈 알림",
                      sub: "1~2인 · 가평 2월 후보",
                    },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setSubmitted(null);
                      }}
                      className={cn(
                        "cursor-pointer rounded-lg px-3.5 py-2.5 text-left transition-all",
                        active
                          ? "bg-card text-foreground shadow-2xs ring-1 ring-border"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span className="block text-xs font-bold sm:text-sm">{tab.title}</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground">
                        {tab.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              {submitted ? (
                <div className="mt-6">
                  <InquirySuccessCard
                    inquiry={submitted}
                    nextStepNotice={
                      submitted.kind === "private_group"
                        ? "필수 조건 확인 후 1영업일 이내 차량 배차 및 방문 시설 여건을 점검해 1차 맞춤 제안서를 회신드립니다."
                        : submitted.kind === "jaemiro_tour"
                          ? "후보일 수요 집계 후 확정된 출발일과 함께, 회원 각자가 승차지를 고르고 개별 신청할 수 있는 모임 안내를 드립니다."
                          : "가평 소셜트립 공식 모집 오픈 시 입력하신 연락처로 별도 전용 신청 안내를 가장 먼저 보내드립니다."
                    }
                    onReset={() => setSubmitted(null)}
                  />
                </div>
              ) : activeTab === "private" ? (
                <form onSubmit={submitPrivate} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="pv-org">단체 / 기관 / 모임명 *</Label>
                      <Input
                        id="pv-org"
                        className="mt-1.5"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder="예: ○○교회 권사회 / △△산악회"
                        maxLength={50}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="pv-headcount">예상 최소~최대 인원 *</Label>
                      <select
                        id="pv-headcount"
                        value={headcountRange}
                        onChange={(e) => setHeadcountRange(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="15명 이하 (단독 vs 합승 비교 희망)">
                          15명 이하 (단독 대절 vs 일반 합승 비교 상담)
                        </option>
                        <option value="16~20명">16~20명 (28인승 여유 단독)</option>
                        <option value="21~26명">21~26명 (28인승 표준 단독)</option>
                        <option value="27명 이상 (복수 차량·별도 배차 협의)">
                          27명 이상 (복수 차량·별도 배차 협의)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="pv-date1">희망 출발 후보일 1순위 *</Label>
                      <Input
                        id="pv-date1"
                        type="date"
                        className="mt-1.5 tabular-nums"
                        value={dateChoice1}
                        onChange={(e) => setDateChoice1(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="pv-date2">희망 출발 후보일 2순위 (권장)</Label>
                      <Input
                        id="pv-date2"
                        type="date"
                        className="mt-1.5 tabular-nums"
                        value={dateChoice2}
                        onChange={(e) => setDateChoice2(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="pv-depart">희망 지정 승차지 및 귀가 마감 시각 *</Label>
                    <Input
                      id="pv-depart"
                      className="mt-1.5"
                      value={departAndReturn}
                      onChange={(e) => setDepartAndReturn(e.target.value)}
                      placeholder="예: 인천 부평역 07:30 출발 · 저녁 19:30 이전 귀가 필수"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="pv-cond">희망 목적지 · 식사 조건 · 정산 증빙 메모</Label>
                    <Textarea
                      id="pv-cond"
                      className="mt-1.5"
                      rows={2}
                      value={privateConditions}
                      onChange={(e) => setPrivateConditions(e.target.value)}
                      placeholder="예: 실내 관람지 위주 동선, 단체 한식당 섭외 및 기관 정산용 증빙 필요"
                      maxLength={400}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="pv-manager">담당자(총무) 성함 *</Label>
                      <Input
                        id="pv-manager"
                        className="mt-1.5"
                        value={managerName}
                        onChange={(e) => setManagerName(e.target.value)}
                        placeholder="김담당"
                        maxLength={30}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="pv-phone">담당자 연락처 *</Label>
                      <Input
                        id="pv-phone"
                        className="mt-1.5 tabular-nums"
                        value={managerPhone}
                        onChange={(e) => setManagerPhone(e.target.value)}
                        placeholder="010-1234-5678"
                        inputMode="tel"
                        maxLength={20}
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" size="lg" className="w-full gap-1.5">
                    <Clock className="h-4.5 w-4.5" aria-hidden="true" />
                    프라이빗 1차 맞춤 제안서 요약서 생성
                  </Button>
                </form>
              ) : activeTab === "jaemiro" ? (
                <form onSubmit={submitJaemiro} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="jm-group-name">모임명 또는 밴드·카페명 *</Label>
                      <Input
                        id="jm-group-name"
                        className="mt-1.5"
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        placeholder="예: 부평 목요 출사모임 / 대학 동기 모임"
                        maxLength={50}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="jm-team-size">예상 동행 인원 *</Label>
                      <select
                        id="jm-team-size"
                        value={teamSize}
                        onChange={(e) => setTeamSize(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="2~4명">2~4명 소규모 동행</option>
                        <option value="5~7명">5~7명 소모임</option>
                        <option value="8~10명">8~10명 모임</option>
                        <option value="11명 이상 (합승·단독 비교 희망)">
                          11명 이상 (합승·단독 비교 희망)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="jm-date">군산 1차 희망 후보일</Label>
                      <select
                        id="jm-date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="2027.01.23(토) · 01.30(토) 양일 모두 가능">
                          01.23(토) · 01.30(토) 양일 모두 가능
                        </option>
                        <option value="2027.01.23(토) 단독 희망">2027.01.23(토) 단독 희망</option>
                        <option value="2027.01.30(토) 단독 희망">2027.01.30(토) 단독 희망</option>
                        <option value="차기 후보지(가평·공주) 오픈 시 안내 희망">
                          차기 후보지(가평·공주) 오픈 시 안내 희망
                        </option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="jm-boarding">희망 승차 거점</Label>
                      <select
                        id="jm-boarding"
                        value={boardingArea}
                        onChange={(e) => setBoardingArea(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="인천 부평구청역권 (06:00)">인천 부평구청역권 (06:00)</option>
                        <option value="부천 송내역 남부권 (06:30)">
                          부천 송내역 남부권 (06:30)
                        </option>
                        <option value="부평·송내 분산 승차 예정">부평·송내 분산 승차 예정</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="jm-leader">총무 / 제안자 성함(별명) *</Label>
                      <Input
                        id="jm-leader"
                        className="mt-1.5"
                        value={leaderName}
                        onChange={(e) => setLeaderName(e.target.value)}
                        placeholder="홍길동"
                        maxLength={30}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="jm-phone">연락처 *</Label>
                      <Input
                        id="jm-phone"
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

                  <div>
                    <Label htmlFor="jm-note">초원사진관 촬영 희망 · 보행 배려 메모 (선택)</Label>
                    <Input
                      id="jm-note"
                      className="mt-1.5"
                      value={groupNote}
                      onChange={(e) => setGroupNote(e.target.value)}
                      placeholder="예: 초원사진관 기념 촬영 희망 / 송내 탑승 일행 좌석 배려 문의"
                      maxLength={200}
                    />
                  </div>

                  <Button type="submit" size="lg" className="w-full gap-1.5">
                    <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
                    소모임 합승 사전 수요조사 요약서 생성
                  </Button>
                </form>
              ) : (
                <form onSubmit={submitSocial} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="sc-seats">참여 형태 *</Label>
                      <select
                        id="sc-seats"
                        value={socialSeats}
                        onChange={(e) => setSocialSeats(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="1인 혼자 참여">1인 혼자 참여</option>
                        <option value="2인 동행 (같은 식사 조 배치 희망)">
                          2인 동행 (같은 식사 조 배치 희망)
                        </option>
                        <option value="2인 동행 (식사 조 분리 무관)">
                          2인 동행 (식사 조 분리 무관)
                        </option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="sc-style">선호 교류 · 관람 스타일</Label>
                      <select
                        id="sc-style"
                        value={socialStyle}
                        onChange={(e) => setSocialStyle(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="점심 동행 + 정원은 내 속도로 자유 관람">
                          점심 동행 + 정원은 내 속도로 자유 관람
                        </option>
                        <option value="점심부터 카페·정원 산책까지 소그룹 교류">
                          점심부터 카페·정원 산책까지 소그룹 교류
                        </option>
                        <option value="당일 현장 분위기에 맞춰 자율 선택">
                          당일 현장 분위기에 맞춰 자율 선택
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <Label htmlFor="sc-nick">현장 사용 별명(닉네임) *</Label>
                      <Input
                        id="sc-nick"
                        className="mt-1.5"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder="예: 겨울정원"
                        maxLength={20}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sc-age">연령대</Label>
                      <select
                        id="sc-age"
                        value={ageBand}
                        onChange={(e) => setAgeBand(e.target.value)}
                        className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground"
                      >
                        <option value="20대">20대</option>
                        <option value="30대">30대</option>
                        <option value="기타 성인">기타 성인</option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="sc-phone">알림 받을 연락처 *</Label>
                      <Input
                        id="sc-phone"
                        className="mt-1.5 tabular-nums"
                        value={socialPhone}
                        onChange={(e) => setSocialPhone(e.target.value)}
                        placeholder="010-1234-5678"
                        inputMode="tel"
                        maxLength={20}
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" size="lg" className="w-full gap-1.5">
                    <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
                    가평 소셜트립 사전 오픈 알림 신청서 생성
                  </Button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* 출발 전 안내 & 자주 묻는 질문 */}
        <section className="grid gap-6 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8 md:grid-cols-[2fr_3fr]">
          <div>
            <p className="text-xs font-bold tracking-wider text-primary uppercase">BEFORE YOU GO</p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">출발 전에 알아두세요</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              최소 출발 인원은 같은 버스에 탑승하는 모든 모임을 합산해 계산합니다. 인원 미달로
              운행이 취소되면 <strong className="text-primary">결제 금액을 100% 전액 환불</strong>해
              드립니다.
            </p>
            <div className="mt-5 space-y-3.5 text-sm">
              <div className="flex items-start gap-2.5">
                <MessagesSquare className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" />
                <p>내 모임방 안에서 공지·대화를 나누고 현지 공동 식비도 깔끔하게 정산합니다.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Stamp className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" />
                <p>본인 결제와 왕복 탑승이 확인되면 디지털 여행여권에 도시 도장이 적립됩니다.</p>
              </div>
            </div>
          </div>
          <GroupQuestions />
        </section>

        {/* 하단 모임 개설 CTA */}
        <section className="rounded-3xl bg-navy p-7 text-center text-navy-foreground shadow-soft sm:p-10">
          <h2 className="text-xl font-extrabold text-white sm:text-2xl">
            지금 무료로 우리 모임방을 열어 볼까요?
          </h2>
          <p className="mt-2 text-sm text-navy-foreground/80 sm:text-base">
            모임을 만들고 후보 날짜를 투표하는 단계에서는 어떠한 여행비도 청구되지 않습니다.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="min-h-12 cursor-pointer rounded-xl bg-white px-6 text-sm font-extrabold text-navy transition-colors hover:bg-white/92 sm:text-base"
              onClick={() => setOpen(true)}
            >
              모임 만들기 · 내 모임 열기
            </button>
            <Link
              to="/club"
              search={{}}
              className="inline-flex min-h-12 items-center rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-bold text-white transition-colors hover:bg-white/18 sm:text-base"
            >
              재미로클럽 회비 장부 먼저 보기
            </Link>
          </div>
        </section>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[90dvh] w-[95vw] overflow-y-auto rounded-2xl p-4 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center"
          aria-describedby={undefined}
        >
          <DialogTitle className="mt-2 mb-1 px-2">모임여행 시작하기</DialogTitle>
          {login}
        </DialogContent>
      </Dialog>
    </div>
  );
}
