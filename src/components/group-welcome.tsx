import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowRight,
  BusFront,
  CalendarCheck,
  Check,
  CircleUserRound,
  Link2,
  MessagesSquare,
  Stamp,
  TicketCheck,
  UsersRound,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { GroupAccount } from "./group-account";
import { GroupQuestions } from "./group-guide";
import { toursQuery } from "@/lib/tours";
import { canBookTour } from "@/lib/booking-window";
import { isSampleTour } from "@/lib/sample-tours";
import { BUSINESS } from "@/lib/business-info";
import { TourCard } from "./tour-card";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: UsersRound,
    title: "모임 만들기",
    text: "한 분이 모임 이름과 별명을 적어요. 이분이 총무예요.",
  },
  {
    icon: Link2,
    title: "친구 초대하기",
    text: "총무가 카톡으로 초대 링크를 보내고 친구의 가입을 승인해요.",
  },
  {
    icon: CalendarCheck,
    title: "날짜 고르기",
    text: "각자 갈 수 있는 날과 타고 싶은 곳을 골라요. 아직 돈은 안 내요.",
  },
  {
    icon: TicketCheck,
    title: "각자 결제하기",
    text: "여행사가 날짜를 정하면 모임에서 각자 자기 자리만 결제해요.",
  },
];

const itinerary = [
  ["06:10", "부평구청역 출발 · 송내역 남부 06:40"],
  ["11:00", "군산근대역사박물관 관람"],
  ["12:00", "원도심에서 일행끼리 자유 점심"],
  ["13:30", "원하는 팀만 초원사진관 근처에서 내 휴대폰으로 기념사진"],
  ["14:05", "근대건축관 관람 후 15:40 귀가 출발"],
  ["저녁", "송내역과 부평에서 차례로 하차"],
];

function TripExample() {
  const [days, setDays] = useState([false, false]);
  const [pickup, setPickup] = useState("미정");
  return (
    <section id="try-trip" className="scroll-mt-28">
      <p className="font-bold text-primary">로그인 없이 체험하기</p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
        군산에서 친구와 남기는 새해 사진 한 장
      </h2>
      <p className="mt-2 text-muted-foreground">
        2027년 1월 사전조사 예시예요. 아래 시간은 예정이며 날짜를 눌러도 답변이 전송되거나 예약되지
        않아요.
      </p>
      <div className="mt-5 grid gap-5 rounded-3xl border bg-card p-4 shadow-soft sm:p-6 md:grid-cols-2 md:gap-8">
        <div>
          <h3 className="text-xl font-bold">군산에서 보내는 하루</h3>
          <ol className="mt-4 space-y-3">
            {itinerary.map(([time, place]) => (
              <li key={time} className="flex gap-3">
                <b className="w-14 shrink-0 text-primary tabular-nums">{time}</b>
                <span>{place}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-xl bg-secondary p-4">
            인솔자가 이동을 돕고, 점심은 일행끼리 골라 각자 부담해요. 촬영은 건너뛰어도 돼요.
          </p>
        </div>
        <div>
          <h3 className="text-xl font-bold">내가 갈 수 있는 날을 눌러 보세요</h3>
          <p className="mt-1 text-muted-foreground">
            친구 세 명이 먼저 답했어요. 두 날 모두 골라도 돼요.
          </p>
          <div className="mt-4 space-y-3">
            {["1월 23일 (토)", "1월 30일 (토)"].map((day, i) => (
              <button
                key={day}
                aria-pressed={days[i]}
                className={cn(
                  "flex min-h-16 w-full flex-wrap items-center justify-between gap-1 rounded-xl border-2 px-3 py-2 font-bold",
                  days[i]
                    ? "border-primary bg-accent text-primary"
                    : "border-border hover:bg-secondary",
                )}
                onClick={() => setDays(days.map((v, j) => (i === j ? !v : v)))}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "grid size-6 place-items-center rounded-md border-2",
                      days[i] ? "border-primary bg-primary text-white" : "border-slate-400",
                    )}
                  >
                    {days[i] && <Check size={19} />}
                  </span>
                  {day}
                </span>
                <span>{3 - i + Number(days[i])}명 가능</span>
              </button>
            ))}
          </div>
          <label className="mt-4 flex flex-wrap items-center justify-between gap-2 font-bold">
            희망 승차지
            <select
              className="min-h-12 rounded-xl border bg-card px-4"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
            >
              <option>미정</option>
              <option>부평</option>
              <option>송내</option>
            </select>
          </label>
          <p role="status" className="mt-4 rounded-xl bg-secondary p-4 font-semibold">
            {days[0]
              ? "1월 23일에는 네 명 모두 갈 수 있어요!"
              : days[1]
                ? "1월 30일에는 나까지 세 명이 갈 수 있어요."
                : "날짜를 누르면 가능한 인원에 나도 포함돼요."}{" "}
            {pickup !== "미정" && `나는 ${pickup}에서 타고 싶어요.`}
          </p>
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
      <h2 className="text-2xl font-extrabold sm:text-3xl">모임여행 판매 일정</h2>
      {q.isPending ? (
        <p role="status">여행 일정을 확인하고 있어요…</p>
      ) : q.isError ? (
        <button className="min-h-12 font-bold text-primary" onClick={() => void q.refetch()}>
          일정을 불러오지 못했어요. 다시 시도하기
        </button>
      ) : (
        <>
          <p className="mt-2 text-muted-foreground">
            사진을 누르면 요금과 일정을 볼 수 있어요. 모임으로 가실 때는 내 모임에서 예약해 주세요.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {groupTours.slice(0, 3).map((t) => (
              <TourCard key={t.id} tour={t} />
            ))}
          </div>
        </>
      )}
      <Link
        className="mt-2 inline-flex min-h-12 items-center gap-2 font-bold text-primary"
        to="/tours"
        search={{ q: "", theme: "", date: "", price: "all" }}
      >
        전체 투어 보기 <ArrowRight size={18} />
      </Link>
    </section>
  );
}

export function GroupWelcome({ login }: { login: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-2 pb-28 leading-relaxed break-keep sm:px-6 sm:text-lg md:pt-6">
      <div className="flex min-h-16 items-center justify-between md:contents">
        <h1 className="flex items-center gap-2 text-xl font-extrabold md:sr-only">
          <BusFront className="text-primary" />
          모임여행
        </h1>
        <GroupAccount>
          <button
            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-bold text-primary md:rounded-full md:bg-primary md:px-3 md:text-sm md:text-primary-foreground lg:text-base"
            onClick={() => setOpen(true)}
          >
            <CircleUserRound size={20} className="md:hidden lg:block" />내 모임 로그인
          </button>
        </GroupAccount>
      </div>
      <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-5 py-8 text-white sm:px-12 sm:py-14">
        <img
          alt=""
          src="/images/hero-bus.jpg"
          className="absolute inset-0 -z-20 size-full object-cover object-[73%_center]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#071e41]/95 via-[#071e41]/70 to-[#071e41]/35 sm:via-[#071e41]/60 sm:to-transparent" />
        <p className="font-bold text-amber-200">재미로 투어 · 인천과 부천에서 떠나는 당일 여행</p>
        <h2 className="mt-4 text-[clamp(1.65rem,5vw,3rem)] leading-[1.24] font-extrabold tracking-tight">
          버스는 함께 타고
          <br />
          군산에선 우리끼리
        </h2>
        <p className="mt-4 leading-relaxed sm:text-xl">
          친구 2~10명도 버스 한 대를 빌릴 필요가 없어요.
          <br className="hidden sm:block" /> 다른 모임과 28인승 버스를 타고, 현지에서는 우리끼리
          다녀요.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <button
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-white px-5 font-bold text-navy hover:bg-blue-50"
            onClick={() => document.getElementById("try-trip")?.scrollIntoView()}
          >
            날짜 고르기 체험 <ArrowDown size={20} />
          </button>
          <button
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/75 bg-black/25 px-5 font-bold hover:bg-black/50"
            onClick={() => setOpen(true)}
          >
            무료로 모임 만들기 <ArrowRight size={20} />
          </button>
        </div>
      </section>
      <div className="mt-9 space-y-12 sm:mt-12 sm:space-y-16">
        <section>
          <h2 className="text-2xl font-extrabold sm:text-3xl">모임은 이렇게 시작해요</h2>
          <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative flex gap-4 sm:block">
                <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-primary">
                  <Icon size={28} />
                </div>
                {i < 3 && (
                  <div className="absolute top-7 right-0 left-20 hidden border-t-2 border-dashed border-blue-200 lg:block" />
                )}
                <div>
                  <h3 className="text-xl font-extrabold sm:mt-4">
                    <span className="text-primary">{i + 1}. </span>
                    {title}
                  </h3>
                  <p className="mt-1 text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl bg-secondary p-5">
            <strong>초대 문자를 받으셨나요?</strong> 받은 링크를 열고 로그인한 뒤 별명을 적어
            주세요. 새 모임을 만들 필요가 없어요.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
            <div>
              <h3 className="font-bold">이미 재미로클럽에 모임이 있으세요?</h3>
              <p className="mt-1 text-muted-foreground">
                같은 계정으로 로그인하면 그 모임 그대로 여행을 준비할 수 있어요.
              </p>
            </div>
            <Link
              to="/club"
              className="inline-flex min-h-12 items-center gap-2 font-bold text-primary"
            >
              평소 출석과 회비는 재미로클럽에서 <ArrowRight size={18} />
            </Link>
          </div>
        </section>
        <TripExample />
        <p className="rounded-2xl border border-blue-200 bg-accent p-5">
          <b>실제 조사에 참여하려면</b> 총무에게 받은 초대 링크나 카페·밴드에 올라온 조사 링크를
          열어 주세요. 판매 일정이 정해지면 내 모임에서 승차지를 고르고 각자 신청·취소할 수 있어요.
        </p>
        <Departures />
        <section className="grid gap-6 md:grid-cols-[2fr_3fr]">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">출발 전에 알아두세요</h2>
            <p className="mt-4">
              출발 인원은 버스에 타는 모든 모임을 합쳐서 세요. 인원이 부족해 여행이 취소되면{" "}
              <strong className="text-primary">결제 금액을 전액 환불</strong>해 드려요.
            </p>
            <div className="mt-6 flex items-start gap-3">
              <MessagesSquare className="mt-1 shrink-0 text-primary" />
              <p>모임 안에서 공지와 대화를 확인하고 식비 같은 공동 경비도 나눠 계산해요.</p>
            </div>
            <div className="mt-4 flex items-start gap-3">
              <Stamp className="mt-1 shrink-0 text-primary" />
              <p>본인 결제와 왕복 탑승이 확인되면 여행여권에 도장이 쌓여요.</p>
            </div>
          </div>
          <GroupQuestions />
        </section>
        <section>
          <h2 className="text-2xl font-extrabold sm:text-3xl">어떤 여행이 우리에게 맞을까요?</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-t-4 border-t-navy p-5">
              <h3 className="text-xl font-bold">재미로 투어</h3>
              <p className="mt-2">
                이미 아는 친구들과 자유롭게 다녀요. 차만 다른 모임과 나눠 타요.
              </p>
              <button
                className="mt-3 min-h-12 font-bold text-primary"
                onClick={() => document.getElementById("try-trip")?.scrollIntoView()}
              >
                군산 날짜 투표 연습 ↑
              </button>
            </article>
            <article className="rounded-2xl border border-t-4 border-t-teal-700 p-5">
              <h3 className="text-xl font-bold">소셜트립 · 준비 중</h3>
              <p className="mt-2">
                혼자 또는 둘이 신청하는 여행이에요. 가평에서 함께 점심을 먹고, 원하는 분만 어울려
                정원을 걷는 코스를 준비하고 있어요.
              </p>
            </article>
            <article className="rounded-2xl border border-t-4 border-t-amber-600 p-5">
              <h3 className="text-xl font-bold">프라이빗 · 단체 전용</h3>
              <p className="mt-2">
                우리만의 버스나 일정이 필요하신가요? 희망 날짜와 인원, 출발지, 귀가 시간을 알려
                주세요.
              </p>
              <a
                className="mt-3 inline-flex min-h-12 items-center font-bold text-primary"
                href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent("단체 전용 차량 상담")}`}
              >
                이메일로 상담하기 →
              </a>
            </article>
          </div>
        </section>
        <section className="rounded-3xl bg-secondary p-6 text-center sm:p-10">
          <h2 className="text-2xl font-bold">이제 친구들을 초대해 볼까요?</h2>
          <p className="mt-2">로그인하고 모임을 만들어도 여행비가 청구되지 않아요.</p>
          <button
            className="mt-5 min-h-14 rounded-xl bg-primary px-6 font-bold text-primary-foreground"
            onClick={() => setOpen(true)}
          >
            모임 만들기 · 내 모임 열기
          </button>
        </section>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[90dvh] w-[95vw] overflow-y-auto rounded-2xl p-4 [&>button]:size-11 [&>button]:grid [&>button]:place-items-center"
          aria-describedby={undefined}
        >
          <DialogTitle className="mt-2 mb-1 px-2">모임여행</DialogTitle>
          {login}
        </DialogContent>
      </Dialog>
    </div>
  );
}
