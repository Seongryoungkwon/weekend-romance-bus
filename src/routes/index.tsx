import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ThemeChips } from "@/components/theme-chips";
import { TourRow } from "@/components/tour-row";
import { WeekendCarousel } from "@/components/weekend-carousel";
import { THEMES, toursQuery } from "@/lib/tours";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "낭만버스 — 주말 당일버스투어 예약" },
      {
        name: "description",
        content:
          "자차 없이 편하게 떠나는 주말 당일치기 버스투어. 가평·강화·파주·양평 근교 나들이를 좌석 실시간 확인하고 바로 예약하세요.",
      },
      { property: "og:title", content: "낭만버스 — 주말 당일버스투어 예약" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content: "주말 하루, 버스 타고 떠나는 근교 당일치기 테마투어. 비회원도 바로 예약할 수 있어요.",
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
        .filter((tour) => tour.status === "open" && tour.remaining_seats > 0 && tour.depart_date >= today)
        .sort((a, b) => a.depart_date.localeCompare(b.depart_date)),
    [today, tours],
  );
  const almostFull = useMemo(
    () => openTours.filter((tour) => tour.remaining_seats <= 5).sort((a, b) => a.remaining_seats - b.remaining_seats),
    [openTours],
  );
  const upcoming = openTours.slice(0, 8);
  const featuredTours = useMemo(() => {
    const prioritized = [...almostFull];
    const included = new Set(prioritized.map((tour) => tour.id));
    for (const tour of openTours) {
      if (prioritized.length >= 5) break;
      if (!included.has(tour.id)) {
        prioritized.push(tour);
        included.add(tour.id);
      }
    }
    return prioritized.slice(0, 5);
  }, [almostFull, openTours]);
  const themeRows = THEMES.map((theme) => ({
    theme,
    tours: openTours.filter((tour) => tour.theme === theme),
  })).filter((row) => row.tours.length > 0);

  const hasFeatured = !isLoading && featuredTours.length > 0;

  return (
    <div>
      <section className="relative">
        <img
          src="/images/hero-bus.jpg"
          alt="주말 근교로 떠나는 낭만버스 승차 모습"
          width={1600}
          height={912}
          className="h-80 w-full object-cover sm:h-96"
        />
        <div className="photo-overlay absolute inset-0" />
        <div className="absolute inset-0 mx-auto flex w-full max-w-6xl flex-col justify-end px-4 pb-14 sm:pb-20">
          <p className="text-xs font-medium text-background/90 sm:text-sm">주말 하루, 버스 타고 떠나는 당일치기</p>
          <h1 className="mt-1.5 max-w-xl text-3xl font-bold text-background sm:mt-2 sm:text-4xl">
            운전은 우리가, 낭만은 그대가
          </h1>
          <p className="mt-2 max-w-lg text-sm text-background/90 sm:text-base">
            자차 없이도 괜찮아요. 집합 장소만 오시면 근교 나들이가 시작됩니다.
          </p>

          {!hasFeatured && (
            <div className="mt-4 flex items-center gap-2 sm:mt-6">
              <span className="inline-flex items-center rounded-full bg-background/20 px-3 py-1.5 text-sm text-background/95 backdrop-blur-sm">
                새로운 투어를 준비 중이에요
              </span>
              <Link
                to="/tours"
                search={{ q: "", date: "", theme: "", price: "all" }}
                className="text-sm font-medium text-background underline underline-offset-4"
              >
                전체 일정 보기
              </Link>
            </div>
          )}
        </div>
      </section>

      {hasFeatured && (
        <div className="relative z-10 mx-auto -mt-16 w-full max-w-6xl sm:-mt-20">
          <WeekendCarousel tours={featuredTours} />
        </div>
      )}

      <section className="mx-auto w-full max-w-6xl px-4 pb-12 pt-10">
        <h2 className="text-2xl font-bold">테마별로 골라보기</h2>
        <div className="mt-5">
          <ThemeChips />
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 pb-8">
        {isLoading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">투어를 불러오는 중이에요...</p>
        ) : openTours.length === 0 ? (
          <div className="border-y border-dashed py-16 text-center">
            <p className="text-sm text-muted-foreground">곧 새로운 출발 일정을 소개할게요.</p>
            <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }} className="mt-2 inline-block text-sm font-medium text-primary">
              전체 투어 보기
            </Link>
          </div>
        ) : (
          <>
            <TourRow
              title="마감임박"
              description="남은 자리가 얼마 없어요"
              tours={almostFull}
              search={{ q: "", date: "", theme: "", price: "all" }}
            />
            <TourRow
              title="가까운 출발순"
              description="가장 가까운 여행부터 차례로 만나보세요"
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
