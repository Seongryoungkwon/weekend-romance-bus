import { useState, type ReactNode } from "react";
import {
  Camera,
  CalendarDays,
  Wallet,
  BookOpen,
  Plus,
  ChevronRight,
  Link2,
  ChevronDown,
  UsersRound,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { action } from "./group-ui";

const examples = [
  {
    icon: CalendarDays,
    title: "출석 확인",
    hint: "날짜 투표부터 당일 출석까지",
    leader: {
      heading: "토요일 공원 산책",
      sub: "두 날짜로 투표한 뒤 일정을 공지해요. 당일에 실제로 온 분을 따로 체크해요.",
      rows: [
        ["날짜 투표", "둘째 토요일 5표"],
        ["참석하겠다고 답한 분", "5명"],
        ["당일 출석", "4명"],
      ],
    },
    member: {
      heading: "이번 모임에 갈 수 있나요?",
      sub: "날짜를 골랐더라도 확정 공지를 보고 참석 여부를 한 번 더 알려 주세요.",
      rows: [
        ["내 투표", "둘째 토요일"],
        ["확정 장소", "공원 정문 · 오전 10시"],
        ["내 답변", "참석해요"],
      ],
    },
  },
  {
    icon: Wallet,
    title: "회비 수납",
    hint: "완납 · 일부 납부 · 미납 구분",
    leader: {
      heading: "이번 달 회비는 한 분에 3만 원",
      sub: "기존 모임 통장에 들어온 금액을 직접 확인하고 기록해요. 계좌는 연결하지 않아요.",
      rows: [
        ["완납 4명", "120,000원"],
        ["일부 납부 1명", "10,000원"],
        ["미납 1명", "0원"],
        ["실제로 받은 회비", "130,000원"],
      ],
    },
    member: {
      heading: "내가 더 낼 회비는 얼마일까요?",
      sub: "평소 쓰던 모임 통장에 보내세요. 총무가 입금을 확인하면 내 납부 내역에 표시돼요.",
      rows: [
        ["이번 달 내 회비", "30,000원"],
        ["총무가 확인한 입금", "10,000원"],
        ["남은 회비", "20,000원"],
      ],
    },
  },
  {
    icon: BookOpen,
    title: "월말 결산",
    hint: "장부와 통장 잔액 맞춰 보기",
    leader: {
      heading: "통장에도 9만 원이 남았나요?",
      sub: "실제로 받은 돈만 더하고 지출을 빼요. 통장과 장부의 잔액이 같으면 이번 달을 마감해요.",
      rows: [
        ["지난달 잔액", "20,000원"],
        ["회비 입금", "+130,000원"],
        ["공금으로 낸 식비", "−60,000원"],
        ["이번 달 잔액", "90,000원"],
      ],
    },
    member: {
      heading: "이번 달 공금은 이렇게 썼어요",
      sub: "모임 결산은 함께 볼 수 있어요. 다른 회원의 납부 내역은 공개되지 않아요.",
      rows: [
        ["지난달 잔액", "20,000원"],
        ["이번 달 수입", "130,000원"],
        ["이번 달 지출", "60,000원"],
        ["다음 달로 넘길 돈", "90,000원"],
      ],
    },
  },
];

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
  const [index, select] = useState(0);
  const [member, setMember] = useState(false);
  const example = examples[index]![member ? "member" : "leader"];
  return (
    <div className="space-y-9 break-keep">
      {form ? (
        <div className="space-y-3">
          <button className="min-h-11 text-base font-bold text-primary" onClick={close}>
            ← 클럽 소개로 돌아가기
          </button>
          {form}
        </div>
      ) : (
        <>
          <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-6 py-9 text-navy-foreground sm:px-12 sm:py-12">
            <img
              alt=""
              src="/images/tour-paju.jpg"
              className="absolute inset-0 -z-20 size-full object-cover object-[70%_55%]"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#071e41]/95 via-[#071e41]/80 to-[#071e41]/40 sm:via-[#071e41]/70 sm:to-transparent" />
            <p className="inline-flex items-center gap-2 text-base font-bold text-amber-200">
              <UsersRound size={21} /> 여행 예약 없이 무료로 이용해요
            </p>
            <h2 className="mt-5 text-[clamp(1.5rem,7vw,1.875rem)] leading-tight font-bold tracking-tight sm:text-5xl">
              매달 돌아오는 모임, <br />
              출석부터 결산까지
            </h2>
            <p className="mt-3 text-base leading-relaxed sm:text-xl">
              총무는 출석과 회비를 한곳에 기록하고,
              <br />
              회원은 내 회비와 모임 잔액을 확인해요.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                className="min-h-14 rounded-xl bg-white px-5 font-bold text-navy max-sm:w-full sm:text-lg"
                onClick={() => document.getElementById("club-demo")?.scrollIntoView()}
              >
                모임 장부 미리 보기 ↓
              </button>
              <button
                className={action + " min-h-14 px-5 text-base max-sm:w-full sm:text-lg"}
                onClick={open}
              >
                <Plus size={19} />
                {guest ? "로그인하고 시작하기" : "무료로 모임 만들기"}
              </button>
            </div>
          </section>
          <details className="group rounded-2xl bg-secondary px-5 text-base">
            <summary className="flex min-h-15 cursor-pointer list-none items-center gap-3 font-bold">
              <Link2 className="text-primary" size={20} />
              친구에게 초대를 받으셨나요?
              <ChevronDown size={18} className="ml-auto group-open:rotate-180" />
            </summary>
            <p className="pb-5 leading-relaxed">
              카페나 밴드에서 받은 초대 링크를 열고 별명을 입력해 참여를 요청하세요. 총무가 승인하면
              여기에서 내 모임을 볼 수 있어요.
            </p>
          </details>
          <section id="club-demo" className="scroll-mt-28">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">우리 모임의 한 달</h2>
            <p className="mt-1 text-base text-muted-foreground">
              총무와 회원이 각각 무엇을 확인하는지 눌러 보세요.
            </p>
            <div className="mt-4 grid max-w-md grid-cols-2 rounded-xl bg-secondary p-1">
              {["총무로 보기", "회원으로 보기"].map((role, i) => (
                <button
                  key={role}
                  aria-pressed={member === Boolean(i)}
                  onClick={() => setMember(Boolean(i))}
                  className={
                    "min-h-12 rounded-lg font-bold sm:text-lg " +
                    (member === Boolean(i) ? "bg-primary text-primary-foreground" : "")
                  }
                >
                  {role}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-[2fr_3fr]">
              <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
                {examples.map(({ icon: Icon, title, hint }, i) => (
                  <button
                    key={title}
                    onClick={() => select(i)}
                    aria-pressed={i === index}
                    className={
                      "flex flex-col items-center justify-center gap-2 rounded-2xl border px-1 py-4 md:flex-row md:justify-start md:gap-4 md:px-5 md:text-left " +
                      (index === i
                        ? "border-primary bg-accent text-primary"
                        : "bg-card hover:bg-secondary")
                    }
                  >
                    <Icon size={22} />
                    <span className="text-base font-bold sm:text-lg">
                      {title}
                      <span className="mt-1 hidden text-base font-normal text-muted-foreground md:block">
                        {hint}
                      </span>
                    </span>
                    <ChevronRight size={18} className="ml-auto hidden md:block" />
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6" aria-live="polite">
                <div className="flex items-center gap-2 text-base font-semibold text-muted-foreground">
                  <Camera size={17} />
                  토요 산책회 · 6명
                  <span className="ml-auto rounded-full bg-secondary px-3 py-1 text-xs">
                    예시 모임
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-bold">{example.heading}</h3>
                <p className="mt-1 text-base text-muted-foreground">{example.sub}</p>
                <dl className="mt-4 space-y-2 border-t pt-3 text-base">
                  {example.rows.map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-2 flex-wrap">
                      <dt className="flex items-center gap-2">{label}</dt>
                      <dd className="font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
          <div className="mt-5 space-y-3 rounded-2xl bg-secondary p-5 leading-relaxed">
            <p>
              <b>휴대폰 사용이 어려운 회원은요?</b> 동의를 받고 총무가 별명으로 등록해 출석과 납부를
              대신 기록할 수 있어요.
            </p>
            <p>
              <b>친구가 대신 낸 식비는요?</b> 함께 먹은 사람끼리 나눠 계산해요. 모임 공금에서 또
              빼지 않아요.
            </p>
            <p>
              <b>여행을 가기로 했다면</b> 같은 모임으로 날짜를 고르세요. 여행비는 각자 여행사에
              결제하고 모임 회비와 따로 관리해요.
            </p>
            <Link className="inline-flex min-h-12 items-center font-bold text-primary" to="/groups">
              모임여행 날짜 고르기 체험 →
            </Link>
          </div>
          {guest && (
            <section>
              <h2 className="text-xl font-bold">함께 떠날 친구를 찾고, 추억도 남겨요</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {[
                  [
                    "ganghwa",
                    "모임 찾기",
                    "로그인하면 관심사별로 모집 중인 모임을 찾아 별명으로 가입을 신청할 수 있어요.",
                  ],
                  [
                    "paju",
                    "우리만의 사진첩",
                    "여행에서 서로 찍어 준 사진을 최대 40장까지 올려요. 승인된 활동 회원끼리만 볼 수 있어요.",
                  ],
                  [
                    "yangpyeong",
                    "나의 여행여권",
                    "결제 후 왕복 탑승을 마치면 여행 도장이 쌓여요. 예약 정보로 재참여 할인과 초대 혜택도 확인해 보세요.",
                  ],
                ].map(([image, title, body]) => (
                  <article key={title} className="overflow-hidden rounded-2xl border bg-card">
                    <img
                      alt=""
                      loading="lazy"
                      className="h-32 w-full object-cover"
                      src={`/images/tour-${image}.jpg`}
                    />
                    <div className="p-4">
                      <h3 className="font-bold">{title}</h3>
                      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{body}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
