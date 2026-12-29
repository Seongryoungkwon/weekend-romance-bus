import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, Check, ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { GroupAccount } from "./group-account";
import { GroupQuestions } from "./group-guide";
import { TourCard } from "./tour-card";
import { toursQuery } from "@/lib/tours";
import { canBookTour } from "@/lib/booking-window";
import { isSampleTour } from "@/lib/sample-tours";
import { BUSINESS } from "@/lib/business-info";
import { cn } from "@/lib/utils";

const PROMISES = [
  {
    num: "01",
    title: "차 한 대 빌리는 부담이 없어요",
    body: "다섯 명 안팎의 소모임도 다른 모임과 28인승 버스를 나눠 타서 전세 비용 부담 없이 다녀옵니다.",
  },
  {
    num: "02",
    title: "점심과 관람은 우리 일행끼리",
    body: "대형 단체식당이나 깃발 이동 없이, 현지에서는 원래 모임 친구들끼리 원하는 속도로 움직입니다.",
  },
  {
    num: "03",
    title: "총무가 여행비를 걷지 않아요",
    body: "가능한 날짜만 함께 고르면 출발 확정 후 각자 본인 자리만 결제하고, 취소도 각자 처리합니다.",
  },
] as const;

const GUNSAN_COURSE = [
  ["06:10", "부평구청역 출발 (송내역 남부 06:40 경유)"],
  ["11:00", "군산근대역사박물관 실내 관람"],
  ["12:00", "군산 원도심에서 일행끼리 자유 점심"],
  ["13:30", "초원사진관 주변 기념사진 (원하는 모임만)"],
  ["14:05", "근대건축관 관람 후 15:40 귀가 출발"],
  ["저녁", "송내역 · 부평구청역 차례로 하차"],
] as const;

function TripExample() {
  const [days, setDays] = useState([true, false]);
  const [pickup, setPickup] = useState("부평");

  return (
    <section id="try-trip" className="scroll-mt-24 border-t border-border pt-12 sm:pt-16">
      <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        군산에서 친구와 남기는 새해 사진 한 장
      </h2>
      <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
        로그인 없이 날짜 투표를 미리 눌러 볼 수 있는 예시 화면입니다. 눌러도 실제 예약이나 결제가
        되지 않아요.
      </p>

      <div className="mt-7 grid gap-8 rounded-3xl border border-border bg-card p-6 sm:p-9 md:grid-cols-2 md:gap-10">
        <div>
          <h3 className="text-xl font-bold text-foreground">군산에서 보내는 하루</h3>
          <ol className="mt-5 space-y-3.5 text-[17px] leading-relaxed">
            {GUNSAN_COURSE.map(([time, place]) => (
              <li key={time} className="flex gap-4">
                <span className="w-14 shrink-0 font-bold text-foreground tabular-nums">{time}</span>
                <span className="text-foreground/85">{place}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl bg-secondary/70 p-4 text-base leading-relaxed text-muted-foreground">
            인솔자가 안전한 이동을 돕고 점심은 일행끼리 골라 드십니다. 최소 인원 미달로 취소되면
            결제 금액은 100% 환불해 드립니다.
          </p>
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <h3 className="text-xl font-bold text-foreground">내가 갈 수 있는 날을 눌러 보세요</h3>
            <p className="mt-1.5 text-base text-muted-foreground">
              일행 세 명이 먼저 답한 예시예요. 두 토요일 모두 골라도 됩니다.
            </p>

            <div className="mt-5 space-y-3 tabular-nums">
              {["1월 23일 (토)", "1월 30일 (토)"].map((day, i) => (
                <button
                  key={day}
                  type="button"
                  aria-pressed={days[i]}
                  onClick={() => setDays(days.map((v, j) => (i === j ? !v : v)))}
                  className={cn(
                    "flex min-h-15 w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-[17px] font-bold transition-colors",
                    days[i]
                      ? "border-foreground bg-secondary/60 text-foreground"
                      : "border-border bg-card text-foreground/80 hover:bg-secondary/40",
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={cn(
                        "grid size-6 place-items-center rounded-md border",
                        days[i]
                          ? "border-foreground bg-foreground text-background"
                          : "border-muted-foreground/40 bg-card",
                      )}
                    >
                      {days[i] && <Check size={16} />}
                    </span>
                    {day}
                  </span>
                  <span className="text-base font-bold text-foreground">
                    {3 - i + Number(days[i])}명 가능
                  </span>
                </button>
              ))}
            </div>

            <label className="mt-5 flex items-center justify-between gap-3 text-[17px] font-bold text-foreground">
              <span>희망 승차지</span>
              <select
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                className="min-h-12 rounded-xl border border-input bg-card px-4 text-base font-semibold text-foreground"
              >
                <option value="부평">부평구청역</option>
                <option value="송내">송내역 남부</option>
                <option value="미정">아직 미정</option>
              </select>
            </label>
          </div>

          <p
            role="status"
            className="mt-6 rounded-2xl bg-secondary/70 p-4 text-base leading-relaxed font-semibold text-foreground"
          >
            {days[0]
              ? "1월 23일(토)에는 나까지 네 명 모두 함께 갈 수 있어요."
              : days[1]
                ? "1월 30일(토)에는 나까지 세 명이 갈 수 있어요."
                : "날짜를 누르면 가능한 인원에 내 응답이 더해집니다."}{" "}
            {pickup !== "미정" && `(${pickup} 탑승 희망)`}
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
  if (q.isPending || q.isError || !groupTours.length) return null;

  return (
    <section className="border-t border-border pt-12 sm:pt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          현재 열린 모임여행 일정
        </h2>
        <Link
          className="inline-flex items-center gap-1.5 text-base font-semibold text-foreground underline underline-offset-4 hover:opacity-75"
          to="/tours"
          search={{ q: "", theme: "", date: "", price: "all" }}
        >
          전체 일정 보기 <ArrowRight size={17} />
        </Link>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {groupTours.slice(0, 3).map((t) => (
          <TourCard key={t.id} tour={t} />
        ))}
      </div>
    </section>
  );
}

export function GroupWelcome({ login }: { login: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-2 pb-28 leading-relaxed break-keep sm:px-6 md:pt-8">
      {/* 모바일 상단 제목 + 데스크톱 헤더 우측 로그인 슬롯 */}
      <div className="flex min-h-14 items-center justify-between md:contents">
        <h1 className="text-lg font-extrabold text-foreground md:sr-only">모임여행</h1>
        <GroupAccount>
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap text-sm font-semibold text-foreground hover:opacity-75 md:rounded-full md:border md:border-border md:bg-card md:px-4"
            onClick={() => setOpen(true)}
          >
            내 모임 로그인
          </button>
        </GroupAccount>
      </div>

      {/* ① 큰 사진 히어로 (전체 어두운 막 + 좌하단 그라데이션으로 상·하단 흰 글씨 가독성 확보) */}
      <section className="relative isolate flex min-h-[23rem] flex-col justify-end overflow-hidden rounded-3xl bg-navy px-6 py-9 text-white sm:min-h-[27rem] sm:px-12 sm:py-14">
        <img
          alt="소나무 해안 산책로를 함께 걷는 모임여행 풍경"
          src="/images/group-hero.jpg"
          className="absolute inset-0 -z-20 size-full object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-black/48" />
        <div className="absolute inset-0 -z-10 bg-linear-to-tr from-black/80 via-black/50 to-black/25" />

        <p className="text-base font-semibold text-white/90 drop-shadow-xs">
          인천 · 부천에서 떠나는 소모임 당일 여행
        </p>
        <h2 className="mt-2.5 max-w-xl text-[clamp(1.85rem,4.6vw,3rem)] leading-[1.2] font-extrabold tracking-tight drop-shadow-sm">
          버스는 함께 타고,
          <br />
          군산에선 우리끼리
        </h2>
        <p className="mt-3.5 max-w-lg text-[17px] leading-relaxed text-white/95 drop-shadow-xs sm:text-lg">
          친구 2~10명도 버스 한 대를 통째로 빌릴 필요가 없어요. 이동은 편안하게 나눠 타고,
          현지에서는 우리 일행끼리 자유롭게 다닙니다.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            className="inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-foreground transition-colors hover:bg-white/92"
            onClick={() =>
              document.getElementById("try-trip")?.scrollIntoView({ behavior: "smooth" })
            }
          >
            날짜 고르기 체험 <ArrowDown size={18} />
          </button>
        </div>
      </section>

      <div className="mt-14 space-y-14 sm:mt-20 sm:space-y-20">
        {/* ② 핵심 약속 3가지 (큰 글씨 17~18px, 무채색·여백 중심) */}
        <section>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            모임여행이 편안한 세 가지 이유
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
            {PROMISES.map((item) => (
              <div key={item.num} className="border-t border-border pt-5">
                <span className="text-sm font-bold text-muted-foreground tabular-nums">
                  {item.num}
                </span>
                <h3 className="mt-2 text-xl font-bold text-foreground">{item.title}</h3>
                <p className="mt-2.5 text-[17px] leading-relaxed text-foreground/80 sm:text-lg">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ③ 인터랙티브 체험 1개 (군산 날짜 투표) + 열린 일정 */}
        <TripExample />
        <Departures />

        {/* ④ 짧은 FAQ & 파란 시작 버튼 1개 */}
        <section className="border-t border-border pt-12 sm:pt-16">
          <div className="grid gap-8 md:grid-cols-[1fr_1.5fr] md:gap-12">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                자주 묻는 질문
              </h2>
              <p className="mt-2.5 text-[17px] leading-relaxed text-muted-foreground">
                초대 링크를 받으신 일행은 새 모임을 만들지 않고, 받은 링크를 열어 바로 날짜를 고르면
                됩니다.
              </p>
            </div>

            <div>
              <GroupQuestions />
              <details className="group border-t border-border">
                <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
                  우리 단체만 단독으로 버스를 빌릴 수도 있나요?
                  <ChevronDown
                    size={18}
                    className="shrink-0 text-muted-foreground group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="space-y-2 pb-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
                  <p>
                    교회·동창회·기업·동호회 등 단독 출발과 맞춤 일정이 필요하시면 희망
                    날짜·인원·출발지를 적어{" "}
                    <a
                      href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent("단체 전용 차량 문의")}`}
                      className="font-semibold text-foreground underline underline-offset-4"
                    >
                      이메일({BUSINESS.email})
                    </a>
                    로 보내 주세요.
                  </p>
                </div>
              </details>
            </div>
          </div>

          <div className="mt-14 rounded-3xl bg-secondary/65 px-6 py-10 text-center sm:px-10 sm:py-12">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              우리 모임방을 무료로 열어 볼까요?
            </h2>
            <p className="mx-auto mt-2.5 max-w-md text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
              모임을 만들고 날짜를 맞추는 동안에는 어떠한 여행비도 청구되지 않아요.
            </p>
            <div className="mt-7 flex flex-col items-center gap-4">
              <button
                type="button"
                className="inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-8 text-lg font-bold text-primary-foreground transition-opacity hover:opacity-92"
                onClick={() => setOpen(true)}
              >
                모임 만들기 · 내 모임 열기 <ArrowRight size={20} />
              </button>
              <Link
                to="/club"
                search={{}}
                className="text-base font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                평소 출석과 회비 관리는 재미로클럽에서
              </Link>
            </div>
          </div>
        </section>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-h-[90dvh] w-[95vw] overflow-y-auto rounded-2xl p-4 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center"
          aria-describedby={undefined}
        >
          <DialogTitle className="mt-2 mb-1 px-2">모임여행</DialogTitle>
          {login}
        </DialogContent>
      </Dialog>
    </div>
  );
}
