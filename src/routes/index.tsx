import { canBookTour } from "@/lib/booking-window";
import { koreaToday } from "@/lib/reviews";
import { GroupTripPrompt, TourLoadError } from "@/components/tour-availability";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ArrowRight, BusFront, Search, Sparkles } from "lucide-react";
import { DepartureCalendar } from "@/components/departure-calendar";
import { JaemiroShowcaseSection } from "@/components/jaemiro-showcase-section";
import { ThemeChips } from "@/components/theme-chips";
import { TourRow } from "@/components/tour-row";
import { WeekendCarousel } from "@/components/weekend-carousel";
import { isLikelyDeparture } from "@/lib/format";
import { departureConfirmed, reservedCount, THEMES, toursQuery } from "@/lib/tours";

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
  // 서버가 읽은 목록을 화면에 그대로 넘겨 첫 숫자가 "-"나 0에서 바뀌며 깜빡이지 않게 합니다.
  loader: async ({ context }) => ({
    tours: await context.queryClient.ensureQueryData(toursQuery).catch(() => undefined),
  }),
  component: Home,
});

function Home() {
  const loaded = Route.useLoaderData();
  const {
    data: tours = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    ...toursQuery,
    ...(loaded.tours && { initialData: loaded.tours, initialDataUpdatedAt: 0 }),
  });
  const today = koreaToday();
  const openTours = useMemo(
    () =>
      tours
        .filter((tour) => canBookTour(tour, today))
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
          departureConfirmed(tour) ||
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
      {/* 사진을 가리지 않는 밝은 히어로 */}
      <section className="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-5 md:pt-8 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-10">
        <img
          src="/images/hero-bus.jpg"
          alt="주말 근교로 떠나는 재미로여행 승차 모습"
          width={1600}
          height={912}
          className="hidden aspect-[16/10] w-full rounded-3xl object-cover object-[60%_center] md:block lg:order-2 lg:aspect-[16/11]"
        />
        <div>
          <h1 className="text-2xl font-extrabold leading-snug tracking-tight break-keep text-foreground md:text-5xl md:leading-[1.18]">
            운전은 우리가, 주말의 여유는 온전히 그대에게
          </h1>
          <p className="mt-4 hidden text-base leading-relaxed break-keep md:block text-muted-foreground">
            자차 없이 집합 장소만 오시면 근교 테마 투어가 시작됩니다. 실시간 잔여석과 출발 확정
            현황을 확인하고 비회원으로 간편하게 예약하세요.
          </p>

          <Link
            to="/tours"
            search={{ q: "", date: "", theme: "", price: "all" }}
            className="mt-4 flex h-13 items-center gap-2.5 rounded-2xl bg-secondary px-4 text-base font-medium text-muted-foreground transition-transform active:scale-[0.98] md:hidden"
          >
            <Search className="h-5 w-5 text-primary" aria-hidden="true" />
            지역이나 투어 이름 검색
          </Link>

          <div className="mt-6 hidden flex-wrap items-center gap-2.5 md:flex">
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              className="inline-flex h-13 items-center gap-1.5 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-primary/92"
            >
              전체 노선 · 일정 검색
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/groups"
              search={{}}
              className="inline-flex h-13 items-center gap-1.5 rounded-full border border-primary/30 bg-accent/65 px-5 text-base font-bold text-primary transition-colors hover:bg-accent"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              모임여행 · 재미로클럽
            </Link>
            <Link
              to="/status"
              search={{ rnum: "" }}
              className="inline-flex h-13 items-center gap-1.5 rounded-full border border-input px-5 text-base font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <BusFront className="h-4 w-4" aria-hidden="true" />
              출발확정 조회
            </Link>
          </div>

          <dl className="mt-7 hidden grid-cols-3 md:grid border-t border-border pt-5 tabular-nums">
            <div>
              <dt className="text-sm text-muted-foreground">모집 중</dt>
              <dd className="mt-0.5 text-2xl font-extrabold text-primary">
                {isLoading || isError ? "-" : `${openTours.length}건`}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">출발확정 · 유력</dt>
              <dd className="mt-0.5 text-2xl font-extrabold text-stage-confirmed">
                {isLoading || isError ? "-" : `${confirmedOrLikely.length}건`}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">마감 임박</dt>
              <dd className="mt-0.5 text-2xl font-extrabold text-destructive">
                {isLoading || isError ? "-" : `${almostFull.length}건`}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {!isLoading && !isError && !openTours.length && (
        <div className="mx-auto mt-6 w-full max-w-6xl px-4">
          <GroupTripPrompt />
        </div>
      )}
      {!isLoading && openTours.length > 0 && (
        <div className="mx-auto mt-6 w-full max-w-6xl px-4 md:mt-14">
          <DepartureCalendar tours={openTours} today={today} />
        </div>
      )}

      {hasFeatured && (
        <div className="mx-auto mt-10 w-full max-w-6xl md:mt-16">
          <WeekendCarousel tours={featuredTours} />
        </div>
      )}

      <section className="mx-auto w-full max-w-6xl px-4 pb-6 pt-8 sm:pt-10">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">테마로 고르기</h2>
        </div>
        <div className="mt-3.5">
          <ThemeChips />
        </div>
      </section>

      <JaemiroShowcaseSection />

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
        ) : isError ? (
          <TourLoadError retry={() => void refetch()} />
        ) : openTours.length === 0 ? null : (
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
            <div className="hidden md:block">
              {themeRows.map((row) => (
                <TourRow
                  key={row.theme}
                  title={row.theme}
                  tours={row.tours}
                  search={{ q: "", date: "", theme: row.theme, price: "all" }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
