import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ThemeChips } from "@/components/theme-chips";
import { WeekendCarousel } from "@/components/weekend-carousel";
import { toursQuery, type Tour } from "@/lib/tours";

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
      {
        property: "og:description",
        content: "주말 하루, 버스 타고 떠나는 근교 당일치기 테마투어. 비회원도 바로 예약할 수 있어요.",
      },
    ],
  }),
  component: Home,
});

type WeekendKey = "this" | "next";

const WEEKEND_TABS: { key: WeekendKey; label: string }[] = [
  { key: "this", label: "이번 주말" },
  { key: "next", label: "다음 주말" },
];

function fmtDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** offsetWeeks=0 → 다가오는 토~일, 1 → 그 다음 주 토~일 */
function weekendRange(offsetWeeks: number): [string, string] {
  const now = new Date();
  const toSat = (6 - now.getDay() + 7) % 7; // 토요일이면 오늘
  const start = new Date(now);
  start.setDate(now.getDate() + toSat + offsetWeeks * 7);
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return [fmtDate(start), fmtDate(end)];
}

function Home() {
  const { data: tours = [], isLoading } = useQuery(toursQuery);
  const [weekend, setWeekend] = useState<WeekendKey>("this");

  const highlights = useMemo(() => {
    const [start, end] = weekendRange(weekend === "this" ? 0 : 1);
    return tours.filter(
      (t: Tour) => t.status === "open" && t.depart_date >= start && t.depart_date <= end,
    );
  }, [tours, weekend]);

  const activeLabel = weekend === "this" ? "이번 주말" : "다음 주말";

  return (
    <div>
      <section className="relative">
        <img
          src="/images/hero-bus.jpg"
          alt="주말 근교로 떠나는 낭만버스 승차 모습"
          width={1600}
          height={912}
          className="h-[26rem] w-full object-cover sm:h-[32rem]"
        />
        <div className="photo-overlay absolute inset-0" />
        <div className="absolute inset-0 mx-auto flex w-full max-w-6xl flex-col justify-end px-4 pb-10">
          <p className="text-sm font-medium text-background/90">주말 하루, 버스 타고 떠나는 당일치기</p>
          <h1 className="mt-2 max-w-xl text-4xl font-bold text-background sm:text-5xl">
            운전은 우리가, 낭만은 그대가
          </h1>
          <p className="mt-3 max-w-lg text-background/90">
            자차 없이도 괜찮아요. 집합 장소만 오시면 근교 나들이가 시작됩니다.
          </p>

          <div
            role="tablist"
            aria-label="주말 선택"
            className="mt-6 inline-flex w-fit gap-1 rounded-full bg-background/95 p-1 shadow-lift"
          >
            {WEEKEND_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={weekend === tab.key}
                onClick={() => setWeekend(tab.key)}
                className={
                  weekend === tab.key
                    ? "rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-colors"
                    : "rounded-full px-5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold">테마별로 골라보기</h2>
        <div className="mt-5">
          <ThemeChips />
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">{activeLabel} 출발</h2>
            <p className="mt-1 text-sm text-muted-foreground">좌석이 남아있는 투어만 모았어요</p>
          </div>
          <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }} className="text-sm font-medium text-primary">
            전체 보기
          </Link>
        </div>

        {isLoading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">투어를 불러오는 중이에요...</p>
        ) : highlights.length === 0 ? (
          <div className="rounded-2xl border border-dashed py-16 text-center">
            <p className="text-sm text-muted-foreground">
              {activeLabel}에 출발하는 모집 중 투어가 아직 없어요.
            </p>
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              className="mt-2 inline-block text-sm font-medium text-primary"
            >
              다른 날짜 투어 전체 보기
            </Link>
          </div>
        ) : (
          <WeekendCarousel key={weekend} tours={highlights} />
        )}
      </section>
    </div>
  );
}
