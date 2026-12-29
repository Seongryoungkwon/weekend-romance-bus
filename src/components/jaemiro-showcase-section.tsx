import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  Coffee,
  Sparkles,
  Stamp,
  TicketCheck,
  Users,
  Vote,
} from "lucide-react";

/** 홈 화면 내 모임여행 3대 라인업 & 재미로클럽 시그니처 소개 섹션 (아너드투어 브랜드 소개 패턴) */
export function JaemiroShowcaseSection() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-10">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-wider text-primary uppercase">
            GROUP TRAVEL & RETENTION CLUB
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            동행 규모에 맞춘 모임여행 · 총무를 돕는 재미로클럽
          </h2>
        </div>
        <Link
          to="/groups"
          search={{}}
          className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
        >
          3대 모임여행 구조 자세히 보기
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* 3대 모임여행 트랙 카드 */}
      <div className="mt-4 grid gap-3.5 md:grid-cols-3">
        <Link
          to="/groups"
          search={{}}
          className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lift"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-foreground">
                2~10인 소모임 합승
              </span>
            </div>
            <h3 className="mt-3.5 text-lg font-extrabold text-foreground group-hover:text-primary">
              재미로 투어 (소모임 합승형)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed break-keep text-muted-foreground">
              이동은 여러 소모임이 28인승 버스를 나눠 타고, 현지 식사와 시간은 일행끼리 자유롭게
              보냅니다. 총무의 일괄 수금·환불 부담을 여행사가 대행합니다.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary sm:text-sm">
            군산 날짜 고르기 체험 · 모임 시작
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          to="/groups"
          search={{}}
          hash="group-inquiry"
          className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lift"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest/12 text-forest">
                <Coffee className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-bold text-forest">
                1~2인 느슨한 교류
              </span>
            </div>
            <h3 className="mt-3.5 text-lg font-extrabold text-foreground group-hover:text-primary">
              소셜트립 (교류형 당일 투어)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed break-keep text-muted-foreground">
              차내 자기소개와 소개팅 분위기를 배제한 2030 전용 트랙. 4~5인 점심 동행으로 어색함만
              덜고 정원 산책은 원하는 속도로 즐깁니다.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary sm:text-sm">
            가평 소셜트립 설계 · 사전 알림
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          to="/groups"
          search={{}}
          hash="group-inquiry"
          className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lift"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-foreground">
                16~26명 단체 단독
              </span>
            </div>
            <h3 className="mt-3.5 text-lg font-extrabold text-foreground group-hover:text-primary">
              프라이빗 (단체 전용 맞춤)
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed break-keep text-muted-foreground">
              교회·동창회·기업·동호회가 출발지와 귀가 시각, 자체 행사를 직접 결정합니다. 필수 조건
              접수 후 1영업일 이내 맞춤 제안서를 드립니다.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary sm:text-sm">
            1영업일 맞춤 견적 요청
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>

      {/* 재미로클럽 대형 네이비 배너 */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-navy/20 bg-navy p-6 text-navy-foreground shadow-soft sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-bold text-sky-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                재미로클럽 (JAEMIRO CLUB)
              </span>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                예약 없이 상시 0원
              </span>
            </div>
            <h3 className="mt-3 text-xl font-extrabold tracking-tight break-keep text-white sm:text-2xl">
              여행이 없는 달에도 총무님의 출석·회비·결산을 무료로 돕습니다
            </h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed break-keep text-navy-foreground/85">
              실제 통장 연동 없는 안심 수동 장부부터 모임 사진첩, 최대 6석(24h) 무료 좌석 보류,
              디지털 여행여권까지 한곳에서 미리 체험하고 시작해 보세요.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                to="/club"
                search={{}}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-white px-5 text-sm font-bold text-navy transition-colors hover:bg-white/92"
              >
                재미로클럽 장부 체험 · 시작하기
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/groups"
                search={{}}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/25 bg-white/8 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/16"
              >
                모임여행 알아보기
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
            <div className="flex items-center gap-3 rounded-xl border border-white/12 bg-white/8 px-3.5 py-3">
              <Vote className="h-4.5 w-4.5 shrink-0 text-sky-300" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-bold text-white">출석 투표 · 회비 · 월 결산 무료</p>
                <p className="text-white/75">모임통장과 여행 결제 대금 100% 분리</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/12 bg-white/8 px-3.5 py-3">
              <TicketCheck className="h-4.5 w-4.5 shrink-0 text-emerald-300" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-bold text-white">총무 최대 6석 · 24시간 좌석 보류</p>
                <p className="text-white/75">회원 각자 승차지 선택 후 1석씩 개별 결제</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-white/12 bg-white/8 px-3.5 py-3">
              <Stamp className="h-4.5 w-4.5 shrink-0 text-amber-300" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-bold text-white">디지털 여행여권 3·6·9·12 스탬프</p>
                <p className="text-white/75">차기 희망 코스 제안권부터 완주 증서까지</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
