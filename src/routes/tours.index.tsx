import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useState } from "react";
import { z } from "zod";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TourDatePicker } from "@/components/tour-date-picker";
import { TourCard } from "@/components/tour-card";
import { CollapsingTitle } from "@/components/collapsing-title";
import { PRICE_RANGES, THEMES, toursQuery } from "@/lib/tours";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  date: fallback(z.string(), "").default(""),
  theme: fallback(z.string(), "").default(""),
  price: fallback(z.string(), "all").default("all"),
});

export const Route = createFileRoute("/tours/")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "주말 당일버스투어 전체보기 — 낭만버스" },
      {
        name: "description",
        content: "날짜·테마·가격대로 골라보는 주말 당일치기 버스투어 목록. 잔여 좌석을 실시간으로 확인하세요.",
      },
      { property: "og:title", content: "주말 당일버스투어 전체보기 — 낭만버스" },
      { property: "og:description", content: "날짜·테마·가격대로 고르는 근교 당일치기 버스투어 목록." },
    ],
  }),
  component: TourList,
});

function TourList() {
  const { q, date, theme, price } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: tours = [], isLoading } = useQuery(toursQuery);
  const [filterOpen, setFilterOpen] = useState(false);

  const range = PRICE_RANGES.find((r) => r.key === price) ?? PRICE_RANGES[0];
  const keyword = q.trim().slice(0, 30).toLowerCase();

  const filtered = tours.filter((tour) => {
    if (keyword && !`${tour.title} ${tour.region} ${tour.theme}`.toLowerCase().includes(keyword)) return false;
    if (date && tour.depart_date !== date) return false;
    if (theme && tour.theme !== theme) return false;
    if ("min" in range && (tour.price < range.min || tour.price > range.max)) return false;
    return true;
  });

  const update = (patch: Partial<{ q: string; date: string; theme: string; price: string }>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }) });

  const activeCount = (theme ? 1 : 0) + (price !== "all" ? 1 : 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <CollapsingTitle>투어 둘러보기</CollapsingTitle>
      <p className="mt-2 text-sm text-muted-foreground">주말마다 새로운 코스가 열려요.</p>

      <div className="mt-6 space-y-3 rounded-2xl bg-card p-4 shadow-soft sm:p-5">
        <div className="flex gap-2">
          <Input
            value={q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="지역이나 투어명을 검색해 보세요"
            maxLength={30}
            className="min-w-0 flex-1"
          />
          <Button
            type="button"
            variant="outline"
            className="relative shrink-0 gap-1.5"
            onClick={() => setFilterOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            필터
            {activeCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                {activeCount}
              </span>
            )}
          </Button>
        </div>

        <TourDatePicker value={date} onChange={(value) => update({ date: value })} />

        {activeCount > 0 && (
          <ul className="flex flex-wrap gap-2">
            {theme && (
              <ActiveFilterChip label={theme} onRemove={() => update({ theme: "" })} />
            )}
            {price !== "all" && (
              <ActiveFilterChip label={range.label} onRemove={() => update({ price: "all" })} />
            )}
          </ul>
        )}
      </div>

      <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-3xl"
        >
          <SheetHeader>
            <SheetTitle>필터</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-5">
            <section>
              <h2 className="text-sm font-semibold">테마</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                <FilterChip active={theme === ""} onClick={() => update({ theme: "" })}>
                  전체 테마
                </FilterChip>
                {THEMES.map((t) => (
                  <FilterChip key={t} active={theme === t} onClick={() => update({ theme: t })}>
                    {t}
                  </FilterChip>
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-sm font-semibold">가격대</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRICE_RANGES.map((r) => (
                  <FilterChip key={r.key} active={price === r.key} onClick={() => update({ price: r.key })}>
                    {r.label}
                  </FilterChip>
                ))}
              </div>
            </section>
          </div>

          <div className="mt-6 flex gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => update({ theme: "", price: "all" })}
              disabled={activeCount === 0}
            >
              초기화
            </Button>
            <Button type="button" className="flex-1" onClick={() => setFilterOpen(false)}>
              적용
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {isLoading ? (
        <p className="py-20 text-center text-sm text-muted-foreground">투어를 불러오는 중이에요...</p>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-medium">조건에 맞는 투어가 없어요.</p>
          <p className="mt-1 text-sm text-muted-foreground">필터를 조금 넓혀볼까요?</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate({ search: { q: "", date: "", theme: "", price: "all" } })}
          >
            필터 초기화
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tour) => (
            <TourCard key={tour.id} tour={tour} />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "rounded-full bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground"
          : "rounded-full bg-secondary px-4 py-1.5 text-sm text-secondary-foreground transition-colors hover:bg-muted"
      }
    >
      {children}
    </button>
  );
}

function ActiveFilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onRemove}
        className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
      >
        {label}
        <X className="h-3 w-3" aria-hidden="true" />
        <span className="sr-only">{label} 필터 해제</span>
      </button>
    </li>
  );
}
