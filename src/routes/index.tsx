import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ArrowRight, BusFront, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { ThemeChips } from "@/components/theme-chips";
import { TourRow } from "@/components/tour-row";
import { WeekendCarousel } from "@/components/weekend-carousel";
import { isLikelyDeparture } from "@/lib/format";
import { reservedCount, THEMES, toursQuery } from "@/lib/tours";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "재미로여행 — 주말 당일버스투어 예약" },
      {
        name: "description",
        content:
          "자차 없이 편하게 떠나는 주말 당일치기 버스투어. 가평·강화·파주·양평 근교 나들이를 좌석 실시간 확인하고 바로 예약하세요.",
      },
      { property: "og:title", content: "재미로여행 — 주말 당일버스투어 예약" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content:
          "주말 하루, 버스 타고 떠나는 근교 당일치기 테마투어. 비회원도 바로 예약할 수 있어요.",
      },
    ],
  }),
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(toursQuery);
  },
  component: Home,
});

function fmtDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Home() {
  const { data: tours = [], isLoading } = useQuery(toursQuery);
  const today = fmtDate(new Date());
  const openTours = useMemo(
    () =>
      tours
        .filter(
          (tour) => tour.status === "open" && tour.remaining_seats > 0 && tour.depart_date >= today,
        )
        .sort((a, b) => a.depart_date.localeCompare(b.depart_date)),
    [today, tours],
  );
  const almostFull = useMemo(
    () =>
      openTours
        .filter((tour) => tour.remaining_seats <= 5)
        .sort((a, b) => a.remaining_seats - b.remaining_seats),
    [openTours],
  );
  const confirmedOrLikely = useMemo(
    () =>
      openTours.filter((tour) => {
        const joined = reservedCount(tour);
        return (
          joined >= tour.min_departure_count ||
          isLikelyDeparture(joined, tour.min_departure_count, tour.status)
        );
      }),
    [openTours],
  );
  const upcoming = openTours.slice(0, 6);
  const featuredTours = useMemo(() => {
    const prioritized = [...almostFull];
    const included = new Set(prioritized.map((tour) => tour.id));
    for (const tour of openTours) {
      if (prioritized.length >= 6) break;
      if (!included.has(tour.id)) {
        prioritized.push(tour);
        included.add(tour.id);
      }
    }
    return prioritized.slice(0, 6);
  }, [almostFull, openTours]);
  const themeRows = THEMES.map((theme) => ({
    theme,
    tours: openTours.filter((tour) => tour.theme === theme),
  })).filter((row) => row.tours.length > 0);

  const hasFeatured = !isLoading && featuredTours.length > 0;

  return (
    <div>
      {/* 네이비 엔터프라이즈 히어로 */}
      <section className="relative overflow-hidden bg-navy text-navy-foreground">
        <img
          src="/images/hero-bus.jpg"
          alt="주말 근교로 떠나는 재미로여행 승차 모습"
          width={1600}
          height={912}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="hero-overlay absolute inset-0" />

        <div className="relative mx-auto flex min-h-[24rem] w-full max-w-6xl flex-col justify-end px-4 pb-16 pt-14 sm:min-h-[28rem] sm:pb-24 sm:pt-20">
          <div className="grid items-end gap-8 lg:grid-cols-[1.35fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-navy/55 px-2.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                WEEKEND BUS CONCIERGE · 실시간 좌석 확정
              </span>
              <h1 className="mt-3 max-w-xl text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl">
                운전은 우리가, 주말의 여유는 온전히 그대에게
              </h1>
              <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-white/92 drop-shadow-xs sm:text-base">
                자차 없이 집합 장소만 오시면 근교 테마 투어가 시작됩니다. 실시간 잔여석과 출발 확정
                현황을 확인하고 비회원으로 간편하게 예약하세요.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/tours"
                  search={{ q: "", date: "", theme: "", price: "all" }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-white px-5 text-sm font-bold text-navy shadow-soft transition-colors hover:bg-white/92"
                >
                  전체 노선 · 일정 검색
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/status"
                  search={{ rnum: "" }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-white/30 bg-navy/55 px-4 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-navy/75"
                >
                  <BusFront className="h-4 w-4" aria-hidden="true" />
                  출발확정 조회
                </Link>
              </div>
            </div>

            {/* 실시간 운행 지표 보드 */}
            <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-white/20 bg-navy/60 p-3.5 shadow-lift backdrop-blur-md tabular-nums sm:p-4">
              <div className="rounded-lg bg-white/8 p-3">
                <p className="text-[11px] font-medium text-white/80">모집 중 노선</p>
                <p className="mt-1 text-xl font-bold text-white sm:text-2xl">
                  {isLoading ? "-" : `${openTours.length}건`}
                </p>
                <p className="mt-0.5 text-[10px] text-sky-200/90">실시간 예약 가능</p>
              </div>
              <div className="rounded-lg bg-white/8 p-3">
                <p className="text-[11px] font-medium text-white/80">출발확정 · 유력</p>
                <p className="mt-1 text-xl font-bold text-emerald-300 sm:text-2xl">
                  {isLoading ? "-" : `${confirmedOrLikely.length}건`}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] text-emerald-200/90">
                  <CheckCircle2 className="h-2.5 w-2.5" aria-hidden="true" />
                  최소인원 충족
                </p>
              </div>
              <div className="rounded-lg bg-white/8 p-3">
                <p className="text-[11px] font-medium text-white/80">마감 임박</p>
                <p className="mt-1 text-xl font-bold text-amber-300 sm:text-2xl">
                  {isLoading ? "-" : `${almostFull.length}건`}
                </p>
                <p className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] text-amber-200/90">
                  <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                  잔여 5석 이하
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {hasFeatured && (
        <div className="relative z-10 mx-auto -mt-10 w-full max-w-6xl sm:-mt-12">
          <WeekendCarousel tours={featuredTours} />
        </div>
      )}

      <section className="mx-auto w-full max-w-6xl px-4 pb-6 pt-8 sm:pt-10">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">테마별 노선 카테고리</h2>
          <span className="text-xs text-muted-foreground">
            원하는 여행 스타일로 빠르게 분류하세요
          </span>
        </div>
        <div className="mt-3.5">
          <ThemeChips />
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 pb-8">
        {isLoading ? (
          <div className="grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-xl border border-border bg-card p-4"
              />
            ))}
          </div>
        ) : openTours.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card py-16 text-center">
            <p className="text-sm font-medium text-foreground">
              현재 모집 중인 주말 출발 일정이 준비 중입니다.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              지난 일정이나 전체 노선 목록을 먼저 확인해 보세요.
            </p>
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground"
            >
              전체 투어 보기
            </Link>
          </div>
        ) : (
          <>
            <TourRow
              title="마감임박 노선"
              description="잔여 좌석 5석 이하로 곧 마감되는 일정입니다"
              tours={almostFull}
              search={{ q: "", date: "", theme: "", price: "all" }}
            />
            <TourRow
              title="가까운 출발 일정"
              description="가장 먼저 출발하는 주말 노선부터 확인하세요"
              tours={upcoming}
              search={{ q: "", date: "", theme: "", price: "all" }}
            />
            {themeRows.map((row) => (
              <TourRow
                key={row.theme}
                title={row.theme}
                tours={row.tours}
                search={{ q: "", date: "", theme: row.theme, price: "all" }}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
