import { canBookTour } from "@/lib/booking-window";
import { koreaToday } from "@/lib/reviews";
import { GroupTripPrompt, TourLoadError } from "@/components/tour-availability";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ArrowRight, BusFront, Search } from "lucide-react";
import { DepartureCalendar } from "@/components/departure-calendar";
import { JaemiroShowcaseSection } from "@/components/jaemiro-showcase-section";
import { ThemeChips } from "@/components/theme-chips";
import { TourRow } from "@/components/tour-row";
import { WeekendCarousel } from "@/components/weekend-carousel";
import { isLikelyDeparture } from "@/lib/format";
import { departureConfirmed, reservedCount, toursQuery } from "@/lib/tours";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "재미로여행 — 주말 당일버스투어 예약" },
      {
        name: "description",
        content:
          "자차 없이 편하게 떠나는 주말 당일치기 버스투어. 근교 나들이와 모임여행을 좌석 실시간 확인하고 바로 예약하세요.",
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

  // 추천 캐러셀에 먼저 노출할 대표 일정(최대 4건)을 고르고, 아래 목록에서는 중복 노출을 제외합니다.
  const featuredTours = useMemo(() => {
    const cap = openTours.length > 6 ? 4 : Math.min(3, openTours.length);
    const prioritized = [...almostFull];
    const included = new Set(prioritized.map((tour) => tour.id));
    for (const tour of openTours) {
      if (prioritized.length >= cap) break;
      if (!included.has(tour.id)) {
        prioritized.push(tour);
        included.add(tour.id);
      }
    }
    return prioritized.slice(0, cap);
  }, [almostFull, openTours]);

  const remainingTours = useMemo(() => {
    const featuredIds = new Set(featuredTours.map((t) => t.id));
    return openTours.filter((t) => !featuredIds.has(t.id));
  }, [featuredTours, openTours]);

  const hasFeatured = !isLoading && featuredTours.length > 0;

  return (
    <div>
      {/* 모바일·데스크톱 모두 여행의 설렘이 느껴지는 대표 사진 히어로 */}
      <section className="mx-auto grid w-full max-w-6xl gap-5 px-4 pt-4 md:pt-8 lg:grid-cols-[1fr_1.32fr] lg:items-center lg:gap-10">
        <img
          src="/images/hero-bus.jpg"
          alt="주말 근교로 떠나는 재미로여행 승차 모습"
          width={1600}
          height={912}
          className="aspect-[16/9] w-full rounded-2xl object-cover object-center md:aspect-[16/10] md:rounded-3xl lg:order-2 lg:aspect-[16/11]"
        />
        <div>
          <h1 className="text-2xl font-extrabold leading-snug tracking-tight break-keep text-foreground md:text-5xl md:leading-[1.18]">
            운전은 우리가, 주말의 여유는 온전히 그대에게
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed break-keep text-muted-foreground md:mt-4 md:text-base">
            자차 없이 집합 장소만 오시면 근교 테마 투어가 시작됩니다. 실시간 잔여석과 출발 확정
            현황을 확인하고 간편하게 예약하세요.
          </p>

          <Link
            to="/tours"
            search={{ q: "", date: "", theme: "", price: "all" }}
            className="mt-4 flex h-12 items-center gap-2.5 rounded-2xl bg-secondary px-4 text-base font-medium text-muted-foreground transition-transform active:scale-[0.98] md:hidden"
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
              to="/status"
              search={{ rnum: "" }}
              className="inline-flex h-13 items-center gap-1.5 rounded-full border border-input px-5 text-base font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <BusFront className="h-4 w-4" aria-hidden="true" />
              출발확정 조회
            </Link>
          </div>

          <dl className="mt-4 grid grid-cols-3 rounded-2xl bg-secondary/55 px-4 py-3 tabular-nums md:mt-7 md:rounded-none md:border-t md:border-border md:bg-transparent md:px-0 md:pt-5 md:pb-0">
            <div>
              <dt className="text-xs text-muted-foreground md:text-sm">모집 중</dt>
              <dd className="mt-0.5 text-lg font-extrabold text-primary md:text-2xl">
                {isLoading || isError ? "-" : `${openTours.length}건`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground md:text-sm">출발확정 · 유력</dt>
              <dd className="mt-0.5 text-lg font-extrabold text-stage-confirmed md:text-2xl">
                {isLoading || isError ? "-" : `${confirmedOrLikely.length}건`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground md:text-sm">마감 임박</dt>
              <dd className="mt-0.5 text-lg font-extrabold text-destructive md:text-2xl">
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

      {hasFeatured && (
        <div className="mx-auto mt-8 w-full max-w-6xl md:mt-14">
          <WeekendCarousel tours={featuredTours} />
        </div>
      )}

      {!isLoading && openTours.length > 0 && (
        <div className="mx-auto mt-8 w-full max-w-6xl px-4 md:mt-14">
          <DepartureCalendar tours={openTours} today={today} />
        </div>
      )}

      <section className="mx-auto w-full max-w-6xl px-4 pb-4 pt-8 sm:pt-10">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">테마로 고르기</h2>
        </div>
        <div className="mt-3.5">
          <ThemeChips />
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 pb-4">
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
        ) : remainingTours.length > 0 ? (
          <TourRow
            title="다가오는 출발 일정"
            description="추천 여행 외에 예약 가능한 다음 출발 노선입니다"
            tours={remainingTours}
            search={{ q: "", date: "", theme: "", price: "all" }}
          />
        ) : null}
      </div>

      <JaemiroShowcaseSection />
    </div>
  );
}
