import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ClubPreview } from "./club-preview";

const PROMISES = [
  {
    image: "people",
    title: "한 번 만든 명부로 출석과 투표",
    body: "초대 링크로 모임방을 계속 이어 쓰고, 스마트폰 사용이 어려운 회원도 별명으로 함께 기록합니다.",
  },
  {
    image: "album",
    title: "통장 연결 없는 안심 회비 장부",
    body: "계좌번호 입력이나 자동 출금 없이 확인한 입출금만 적고, 개인이 대신 낸 식비는 공금과 따로 나눕니다.",
  },
  {
    image: "passport",
    title: "우리만의 사진첩과 여행여권",
    body: "승인된 회원끼리만 여행 사진을 모아 보고, 모임 여행을 다녀올 때마다 여권에 도장이 쌓입니다.",
  },
] as const;

const FAQS = [
  {
    q: "여행을 예약하지 않아도 무료로 쓸 수 있나요?",
    a: "네. 여행 계획이 없는 달에도 출석 체크, 모임 투표, 회비 장부와 월 결산을 무료로 이용하실 수 있습니다.",
  },
  {
    q: "친구에게 초대 링크를 받았어요. 어떻게 참여하나요?",
    a: "새 모임을 만들 필요 없이, 카톡·밴드·카페에서 받은 초대 링크를 열고 별명만 입력해 주세요. 총무가 승인하면 바로 내 모임이 열립니다.",
  },
  {
    q: "휴대폰 로그인이 어려운 회원도 함께 관리할 수 있나요?",
    a: "네. 회원 동의를 받아 총무가 별명으로 명부에 추가하면 출석과 회비 납부 내역을 대신 기록할 수 있습니다.",
  },
  {
    q: "모임 회비와 여행 결제 대금이 섞이지는 않나요?",
    a: "섞이지 않습니다. 모임 회비는 기존 모임통장 기준으로 총무가 기록만 하고, 여행비는 출발일이 정해졌을 때 각자 여행사에 개별 결제합니다.",
  },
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
  if (form) {
    return (
      <div className="space-y-3 break-keep">
        <button
          type="button"
          className="min-h-11 cursor-pointer text-base font-bold text-foreground underline underline-offset-4"
          onClick={close}
        >
          ← 클럽 소개로 돌아가기
        </button>
        {form}
      </div>
    );
  }

  return (
    <div className="space-y-14 break-keep sm:space-y-20">
      {/* ① 큰 사진 히어로 (전체 어두운 베일 + 좌하단 그라데이션으로 야외·모바일 가독성 강화) */}
      <section className="relative isolate flex min-h-[23rem] flex-col justify-end overflow-hidden rounded-3xl bg-navy px-6 py-9 text-white sm:min-h-[27rem] sm:px-12 sm:py-14">
        <img
          alt="함께 모임을 이어가는 재미로클럽"
          src="/images/tour-paju.jpg"
          className="absolute inset-0 -z-20 size-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-black/50" />
        <div className="absolute inset-0 -z-10 bg-linear-to-tr from-black/82 via-black/52 to-black/28" />

        <p className="text-base font-semibold text-white/90 drop-shadow-xs">
          여행 예약 없이 무료로 쓰는 우리 모임 공간
        </p>
        <h2 className="mt-2.5 max-w-xl text-[clamp(1.85rem,4.6vw,3rem)] leading-[1.2] font-extrabold tracking-tight drop-shadow-sm">
          매달 돌아오는 모임,
          <br />
          출석부터 결산까지 한곳에
        </h2>
        <p className="mt-3.5 max-w-lg text-[17px] leading-relaxed text-white/95 drop-shadow-xs sm:text-lg">
          총무는 출석과 회비를 통장 연동 걱정 없이 한곳에 기록하고, 회원은 내 회비와 모임 잔액을
          투명하게 확인합니다.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            className="inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-foreground transition-colors hover:bg-white/92"
            onClick={() =>
              document.getElementById("club-demo")?.scrollIntoView({ behavior: "smooth" })
            }
          >
            모임 장부 미리 보기 <ArrowDown size={18} />
          </button>
        </div>
      </section>

      {/* ② 핵심 약속 3가지 (큰 사진 + 17~18px 큰 글씨, 테두리 상자 없음) */}
      <section>
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          총무도 모임을 편하게 즐길 수 있도록
        </h2>
        <div className="mt-8 grid gap-9 md:grid-cols-3 md:gap-8">
          {PROMISES.map((item) => (
            <article key={item.title}>
              <img
                alt=""
                loading="lazy"
                width="900"
                height="600"
                src={`/images/club-${item.image}.webp`}
                className="aspect-[3/2] w-full rounded-2xl object-cover"
              />
              <h3 className="mt-4 text-xl font-bold text-foreground">{item.title}</h3>
              <p className="mt-2 text-[17px] leading-relaxed text-foreground/80 sm:text-lg">
                {item.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ③ 인터랙티브 체험 1개 (실제 모임 장부 미리 보기) */}
      <div className="border-t border-border pt-12 sm:pt-16">
        <ClubPreview />
      </div>

      {/* ④ 짧은 FAQ & 파란 시작 버튼 1개 */}
      <section className="border-t border-border pt-12 sm:pt-16">
        <div className="grid gap-8 md:grid-cols-[1fr_1.5fr] md:gap-12">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              자주 묻는 질문
            </h2>
            <p className="mt-2.5 text-[17px] leading-relaxed text-muted-foreground">
              계좌번호나 비밀번호는 절대 적지 않으며, 언제든 무료로 시작할 수 있어요.
            </p>
          </div>

          <div className="divide-y divide-border border-y border-border">
            {FAQS.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-3 text-[17px] font-bold text-foreground [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown
                    size={18}
                    className="shrink-0 text-muted-foreground group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="pb-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-14 rounded-3xl bg-secondary/65 px-6 py-10 text-center sm:px-10 sm:py-12">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            우리 모임 장부를 무료로 시작해 볼까요?
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
            카드 등록이나 월 회비 없이 지금 바로 우리 모임방을 만들 수 있어요.
          </p>
          <div className="mt-7 flex flex-col items-center gap-4">
            <button
              type="button"
              className="inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-8 text-lg font-bold text-primary-foreground transition-opacity hover:opacity-92"
              onClick={open}
            >
              {guest ? "로그인하고 무료로 시작하기" : "무료로 모임 만들기"} <ArrowRight size={20} />
            </button>
            <Link
              to="/groups"
              search={{}}
              className="text-base font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              모임여행 날짜 고르기 체험 보기
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
