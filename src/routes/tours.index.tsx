import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { format, isValid, parseISO, startOfDay } from "date-fns";
import { ko } from "date-fns/locale";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { CalendarDays, List, MapPin, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TourDatePicker } from "@/components/tour-date-picker";
import { TourCard } from "@/components/tour-card";
import { CollapsingTitle } from "@/components/collapsing-title";
import { allBoardingPointsQuery } from "@/lib/boarding-points";
import { getTourStage, TOUR_STAGE_LABEL, type TourStage } from "@/lib/tour-stage";
import { PRICE_RANGES, THEMES, toursQuery, type Tour } from "@/lib/tours";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  date: fallback(z.string(), "").default(""),
  theme: fallback(z.string(), "").default(""),
  price: fallback(z.string(), "all").default("all"),
  view: fallback(z.enum(["list", "calendar"]), "list").default("list"),
  boarding: fallback(z.string(), "all").default("all"),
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
  const { q, date, theme, price, view, boarding } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: tours = [], isLoading } = useQuery(toursQuery);
  const { data: boardingPoints = [], isLoading: boardingPointsLoading } = useQuery(allBoardingPointsQuery);
  const [filterOpen, setFilterOpen] = useState(false);

  const range = PRICE_RANGES.find((r) => r.key === price) ?? PRICE_RANGES[0];
  const keyword = q.trim().slice(0, 30).toLowerCase();
  const boardingOptions = [...new Set(boardingPoints.map((point) => point.place))].sort((a, b) =>
    a.localeCompare(b, "ko"),
  );
  const tourIdsAtBoarding = new Set(
    boardingPoints.filter((point) => point.place === boarding).map((point) => point.tour_id),
  );

  const matchingTours = tours.filter((tour) => {
    if (keyword && !`${tour.title} ${tour.region} ${tour.theme}`.toLowerCase().includes(keyword)) return false;
    if (theme && tour.theme !== theme) return false;
    if ("min" in range && (tour.price < range.min || tour.price > range.max)) return false;
    if (boarding !== "all" && !tourIdsAtBoarding.has(tour.id)) return false;
    return true;
  });
  const filtered = matchingTours.filter((tour) => !date || tour.depart_date === date);
  const selectedDate = parseDate(date);
  const availableDateStrings = [...new Set(matchingTours.map((tour) => tour.depart_date))].sort();
  const availableDates = availableDateStrings.map(parseDate).filter((value): value is Date => Boolean(value));
  const nearestUpcomingDate = availableDateStrings.find((tourDate) => tourDate >= format(new Date(), "yyyy-MM-dd"));
  const selectedTours = date ? matchingTours.filter((tour) => tour.depart_date === date) : [];
  const nextDate = date
    ? availableDateStrings.find((tourDate) => tourDate > date && tourDate >= format(new Date(), "yyyy-MM-dd"))
    : nearestUpcomingDate;

  const update = (patch: Partial<{ q: string; date: string; theme: string; price: string; view: "list" | "calendar"; boarding: string }>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }) });

  useEffect(() => {
    if (view === "calendar" && !date && nearestUpcomingDate) {
      void update({ date: nearestUpcomingDate });
    }
  }, [view, date, nearestUpcomingDate]);

  const activeCount = (theme ? 1 : 0) + (price !== "all" ? 1 : 0) + (boarding !== "all" ? 1 : 0);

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

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TourDatePicker value={date} onChange={(value) => update({ date: value })} />
          <div className="flex min-w-0 flex-col gap-2 min-[420px]:flex-row min-[420px]:items-center">
            <div className="grid shrink-0 grid-cols-2 rounded-lg bg-secondary p-1" aria-label="보기 방식">
              <Button
                type="button"
                size="sm"
                variant={view === "list" ? "default" : "ghost"}
                className="shadow-none"
                aria-pressed={view === "list"}
                onClick={() => update({ view: "list" })}
              >
                <List aria-hidden="true" />
                목록형
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === "calendar" ? "default" : "ghost"}
                className="shadow-none"
                aria-pressed={view === "calendar"}
                onClick={() => update({ view: "calendar", date: date || nearestUpcomingDate || "" })}
              >
                <CalendarDays aria-hidden="true" />
                달력형
              </Button>
            </div>
            <Select value={boarding} onValueChange={(value) => update({ boarding: value, date: "" })}>
              <SelectTrigger className="min-w-0 bg-background min-[420px]:w-40" aria-label="탑승지 필터">
                <MapPin className="mr-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                <SelectValue placeholder="탑승지 전체" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">탑승지 전체</SelectItem>
                {boardingOptions.map((place) => (
                  <SelectItem key={place} value={place}>{place}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {activeCount > 0 && (
          <ul className="flex flex-wrap gap-2">
            {theme && (
              <ActiveFilterChip label={theme} onRemove={() => update({ theme: "" })} />
            )}
            {price !== "all" && (
              <ActiveFilterChip label={range.label} onRemove={() => update({ price: "all" })} />
            )}
            {boarding !== "all" && (
              <ActiveFilterChip label={`탑승 ${boarding}`} onRemove={() => update({ boarding: "all", date: "" })} />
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
              onClick={() => update({ theme: "", price: "all", boarding: "all", date: "" })}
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

      {isLoading || boardingPointsLoading ? (
        <p className="py-20 text-center text-sm text-muted-foreground">투어를 불러오는 중이에요...</p>
      ) : view === "calendar" ? (
        <CalendarTourView
          availableDates={availableDates}
          selectedDate={selectedDate}
          selectedTours={selectedTours}
          nextDate={nextDate}
          onSelect={(value) => update({ date: value })}
        />
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-medium">조건에 맞는 투어가 없어요.</p>
          <p className="mt-1 text-sm text-muted-foreground">필터를 조금 넓혀볼까요?</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate({ search: { q: "", date: "", theme: "", price: "all", view: "list", boarding: "all" } })}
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

function parseDate(value: string) {
  if (!value) return undefined;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : undefined;
}

function CalendarTourView({
  availableDates,
  selectedDate,
  selectedTours,
  nextDate,
  onSelect,
}: {
  availableDates: Date[];
  selectedDate: Date | undefined;
  selectedTours: Tour[];
  nextDate: string | undefined;
  onSelect: (value: string) => void;
}) {
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(selectedDate ?? availableDates[0] ?? today);
  const statusDates = useMemo(() => groupDatesByStage(selectedTours, availableDates), [selectedTours, availableDates]);

  useEffect(() => {
    if (selectedDate) setMonth(selectedDate);
  }, [selectedDate]);
  const selectedLabel = selectedDate
    ? format(selectedDate, "M월 d일 EEEE", { locale: ko })
    : "선택한 날짜";

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(19rem,24rem)_1fr]">
      <div className="glass-surface w-full min-w-0 overflow-hidden rounded-2xl border p-2 shadow-soft sm:p-4">
        <Calendar
          mode="single"
          selected={selectedDate}
          month={month}
          onMonthChange={setMonth}
          onSelect={(value) => value && onSelect(format(value, "yyyy-MM-dd"))}
          locale={ko}
          formatters={{ formatCaption: (value) => format(value, "yyyy년 M월", { locale: ko }) }}
          modifiers={{ ...statusDates, past: { before: today } }}
          modifiersClassNames={{ past: "opacity-35" }}
          components={{ DayButton: TourCalendarDayButton }}
          className="pointer-events-auto w-full bg-transparent p-1 [--cell-size:clamp(2.15rem,11vw,2.75rem)] sm:p-2"
          classNames={{ root: "w-full", month: "w-full", months: "w-full", day: "aspect-square w-full" }}
        />
        <ul className="flex flex-wrap gap-x-3 gap-y-1.5 px-2 pb-2 pt-1 text-xs text-muted-foreground" aria-label="투어 상태 범례">
          {STAGE_ORDER.map((stage) => (
            <li key={stage} className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${STAGE_DOT_CLASS[stage]}`} aria-hidden="true" />
              {TOUR_STAGE_LABEL[stage]}
            </li>
          ))}
        </ul>
      </div>

      <section className="min-w-0" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl">{selectedLabel} 출발</h2>
          {selectedTours.length > 0 && (
            <span className="shrink-0 text-sm text-muted-foreground">{selectedTours.length}개 투어</span>
          )}
        </div>
        {selectedTours.length > 0 ? (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {selectedTours.map((tour) => <TourCard key={tour.id} tour={tour} concealAlmostFullSeats />)}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-card px-5 py-12 text-center shadow-soft">
            <CalendarDays className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 font-medium">이 날짜에는 예정된 투어가 없어요.</p>
            <p className="mt-1 text-sm text-muted-foreground">다른 날짜를 선택해 주세요.</p>
            {nextDate && (
              <Button type="button" variant="outline" className="mt-5" onClick={() => onSelect(nextDate)}>
                다음 투어 날짜로 이동
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function TourCalendarDayButton(props: React.ComponentProps<typeof CalendarDayButton>) {
  const stage = STAGE_ORDER.find((value) => Boolean(props.modifiers[value]));
  return (
    <CalendarDayButton
      {...props}
      className={stage
        ? `relative after:absolute after:bottom-1 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full ${STAGE_DOT_AFTER_CLASS[stage]}`
        : undefined}
    />
  );
}

const STAGE_ORDER: TourStage[] = ["almostFull", "confirmed", "recruiting", "closed"];

const STAGE_DOT_CLASS: Record<TourStage, string> = {
  almostFull: "bg-primary",
  confirmed: "bg-accent-foreground",
  recruiting: "bg-secondary-foreground",
  closed: "bg-muted-foreground",
};

const STAGE_DOT_AFTER_CLASS: Record<TourStage, string> = {
  almostFull: "after:bg-primary data-[selected-single=true]:after:ring-1 data-[selected-single=true]:after:ring-primary-foreground",
  confirmed: "after:bg-accent-foreground",
  recruiting: "after:bg-secondary-foreground",
  closed: "after:bg-muted-foreground",
};

function groupDatesByStage(selectedTours: Tour[], availableDates: Date[]): Record<TourStage, Date[]> {
  const available = new Set(availableDates.map((date) => format(date, "yyyy-MM-dd")));
  const stagesByDate = new Map<string, TourStage>();

  for (const tour of selectedTours) {
    if (!available.has(tour.depart_date)) continue;
    const stage = getTourStage(tour);
    const current = stagesByDate.get(tour.depart_date);
    if (!current || STAGE_ORDER.indexOf(stage) < STAGE_ORDER.indexOf(current)) {
      stagesByDate.set(tour.depart_date, stage);
    }
  }

  const result: Record<TourStage, Date[]> = { confirmed: [], recruiting: [], almostFull: [], closed: [] };
  for (const date of availableDates) {
    const stage = stagesByDate.get(format(date, "yyyy-MM-dd"));
    if (stage) result[stage].push(date);
  }
  return result;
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
