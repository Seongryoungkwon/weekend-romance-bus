import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeChips } from "@/components/theme-chips";
import { WeekendCarousel } from "@/components/weekend-carousel";
import { toursQuery } from "@/lib/tours";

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

const THEME_BANNERS = [
  { theme: "근교나들이", label: "근교 나들이", desc: "여유로운 산책 코스", icon: Leaf },
  { theme: "사진스팟", label: "사진 스팟", desc: "인생사진 명소 투어", icon: Camera },
  { theme: "미식투어", label: "미식 투어", desc: "골목 맛집 순례", icon: UtensilsCrossed },
  { theme: "힐링", label: "힐링", desc: "느리게 쉬어가는 하루", icon: MapPin },
];

function Home() {
  const navigate = useNavigate();
  const { data: tours = [], isLoading } = useQuery(toursQuery);
  const [region, setRegion] = useState("");
  const [date, setDate] = useState("");

  const highlights = tours.filter((t) => t.status === "open").slice(0, 4);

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

          <form
            className="mt-6 flex w-full max-w-2xl flex-col gap-2 rounded-2xl bg-background/95 p-3 shadow-lift sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/tours", search: { q: region.trim(), date, theme: "", price: "all" } });
            }}
          >
            <label className="flex flex-1 items-center gap-2 rounded-xl bg-secondary px-3">
              <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">지역 검색</span>
              <Input
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="어디로 갈까요? (예: 가평)"
                maxLength={30}
                className="border-0 bg-transparent shadow-none focus-visible:ring-0"
              />
            </label>
            <label className="flex items-center gap-2 rounded-xl bg-secondary px-3">
              <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">출발일</span>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border-0 bg-transparent shadow-none focus-visible:ring-0"
              />
            </label>
            <Button type="submit" size="lg" className="gap-2">
              <Search className="h-4 w-4" aria-hidden="true" />
              투어 찾기
            </Button>
          </form>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-bold">테마별로 골라보기</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THEME_BANNERS.map(({ theme, label, desc, icon: Icon }) => (
            <Link
              key={theme}
              to="/tours"
              search={{ q: "", date: "", theme, price: "all" }}
              className="rounded-2xl bg-card p-5 shadow-soft transition-all hover:-translate-y-1 hover:shadow-lift"
            >
              <span className="warm-gradient inline-flex h-10 w-10 items-center justify-center rounded-full text-primary-foreground">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-semibold">{label}</p>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">이번 주말 출발</h2>
            <p className="mt-1 text-sm text-muted-foreground">좌석이 남아있는 투어만 모았어요</p>
          </div>
          <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }} className="text-sm font-medium text-primary">
            전체 보기
          </Link>
        </div>

        {isLoading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">투어를 불러오는 중이에요...</p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
