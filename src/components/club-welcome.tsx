import { useState, type ReactNode } from "react";
import {
  Camera,
  CalendarDays,
  Wallet,
  Vote,
  Plus,
  ChevronRight,
  Link2,
  ChevronDown,
  Check,
} from "lucide-react";
import { action } from "./group-ui";

const examples = [
  {
    icon: CalendarDays,
    title: "일정과 출석",
    hint: "누가 오는지 한눈에 확인해요",
    heading: "군산 골목 사진 산책",
    sub: "토요일 오전 8시 · 주안역 집합",
    rows: [
      ["참석", "4명"],
      ["불참", "1명"],
      ["응답 대기", "1명"],
    ],
  },
  {
    icon: Wallet,
    title: "회비와 정산",
    hint: "모은 돈과 쓴 돈을 기록해요",
    heading: "이번 달 남은 공금",
    sub: "이월금 없이 시작한 모임의 예시예요.",
    rows: [
      ["회비 3만 원 × 6명", "+180,000원"],
      ["점심 식비", "−60,000원"],
      ["잔액", "120,000원"],
    ],
  },
  {
    icon: Vote,
    title: "모임 투표",
    hint: "다음 여행지를 함께 골라요",
    heading: "다음 사진 여행은 어디로 갈까요?",
    sub: "6명 모두 투표했어요.",
    rows: [
      ["강화 교동도", "3표"],
      ["파주 헤이리", "2표"],
      ["양평 두물머리", "1표"],
    ],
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
  const example = examples[index] ?? examples[0]!;
  return (
    <div className="space-y-7">
      {form ? (
        <div className="space-y-3">
          <button className="min-h-11 text-sm font-bold text-primary" onClick={close}>
            ← 클럽 소개로 돌아가기
          </button>
          {form}
        </div>
      ) : (
        <>
          <section className="relative isolate overflow-hidden rounded-3xl bg-navy px-6 py-9 text-navy-foreground sm:px-12 sm:py-12">
            <img
              alt=""
              src="/images/hero-bus.jpg"
              className="absolute inset-0 -z-20 size-full object-cover object-[70%_55%]"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy via-navy/75 to-navy/25 sm:via-navy/60 sm:to-transparent" />
            <p className="inline-flex items-center gap-2 text-sm font-bold">
              <Camera size={18} /> 여행 예약 없이 시작할 수 있어요
            </p>
            <h2 className="mt-5 text-[clamp(1.25rem,7vw,1.75rem)] leading-tight font-bold tracking-tight sm:text-4xl">
              친구들과 떠나는 주말, <br />
              준비부터 정산까지
            </h2>
            <p className="mt-3 text-sm leading-relaxed sm:text-base">
              여행지를 투표로 고르고 참석자를 확인하세요.
              <br />
              회비와 식비를 정산하고 사진도 함께 나눠요.
            </p>
            <button className={action + " mt-6 min-h-12 px-6 text-base"} onClick={open}>
              <Plus size={19} />
              {guest ? "로그인하고 내 모임 시작하기" : "무료로 모임 만들기"}
            </button>
          </section>
          <details className="group rounded-2xl bg-secondary px-5 text-sm">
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
          <section>
            <h2 className="text-xl font-bold tracking-tight">사진 모임 6명의 군산 여행</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              예시 모임이에요. 항목을 눌러 여행 준비 과정을 살펴보세요.
            </p>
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
                    <span className="text-xs font-bold sm:text-base">
                      {title}
                      <span className="mt-1 hidden text-sm font-normal text-muted-foreground md:block">
                        {hint}
                      </span>
                    </span>
                    <ChevronRight size={18} className="ml-auto hidden md:block" />
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6" aria-live="polite">
                <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <Camera size={17} />
                  토요일 사진 친구들
                  <span className="ml-auto rounded-full bg-secondary px-3 py-1 text-xs">
                    예시 모임
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold">{example.heading}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{example.sub}</p>
                <dl className="mt-4 space-y-2 border-t pt-3 text-sm">
                  {example.rows.map(([label, value], i) => (
                    <div key={label} className="flex items-center justify-between">
                      <dt className="flex items-center gap-2">
                        {index === 0 && i === 0 && <Check size={16} className="text-primary" />}
                        {label}
                      </dt>
                      <dd className="font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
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
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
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
