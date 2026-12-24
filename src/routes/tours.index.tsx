import { canBookTour, isPastTour } from "@/lib/booking-window";
import { koreaToday } from "@/lib/reviews";
import { GroupTripPrompt, TourLoadError } from "@/components/tour-availability";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { format, isValid, parseISO, startOfMonth } from "date-fns";
import { ko } from "date-fns/locale";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { CalendarDays, List, MapPin, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TourDatePicker } from "@/components/tour-date-picker";
import { DateStrip } from "@/components/date-strip";
import { TourListItem } from "@/components/tour-list-item";
import { TourCard } from "@/components/tour-card";
import { CollapsingTitle } from "@/components/collapsing-title";
import { allBoardingPointsQuery } from "@/lib/boarding-points";
import { getTourStage, TOUR_STAGE_LABEL, type TourStage } from "@/lib/tour-stage";
import { PRICE_RANGES, THEMES, toursQuery, type Tour } from "@/lib/tours";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  date: fallback(z.string(), "").default(""),
  theme: fallback(z.string(), "").default(""),
  price: fallback(z.string(), "all").default("all"),
  boarding: fallback(z.string(), "all").default("all"),
  view: fallback(z.enum(["list", "calendar"]), "list").default("list"),
});

export const Route = createFileRoute("/tours/")({
  staticData: { sitemap: true },
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "주말 당일버스투어 전체보기 — 재미로여행" },
      {
        name: "description",
        content:
          "날짜·테마·가격대로 골라보는 주말 당일치기 버스투어 목록. 잔여 좌석을 실시간으로 확인하세요.",
      },
      { property: "og:title", content: "주말 당일버스투어 전체보기 — 재미로여행" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "날짜·테마·가격대로 고르는 근교 당일치기 버스투어 목록.",
      },
    ],
  }),
  // 서버가 읽은 목록을 그대로 넘겨 서버 화면과 브라우저 첫 화면이 어긋나지 않게 합니다.
  loader: async ({ context }) => {
    const [tours, boardingPoints] = await Promise.all([
      context.queryClient.ensureQueryData(toursQuery).catch(() => undefined),
      context.queryClient.ensureQueryData(allBoardingPointsQuery).catch(() => undefined),
    ]);
    return { tours, boardingPoints };
  },
  component: TourList,
});

function TourList() {
  const { q, date, theme, price, view, boarding } = Route.useSearch();
  const navigate = Route.useNavigate();
  const loaded = Route.useLoaderData();
  const {
    data: allTours = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    ...toursQuery,
    ...(loaded.tours && { initialData: loaded.tours, initialDataUpdatedAt: 0 }),
  });
  const {
    data: boardingPoints = [],
    isLoading: boardingPointsLoading,
    isError: boardingError,
    refetch: retryBoarding,
  } = useQuery({
    ...allBoardingPointsQuery,
    ...(loaded.boardingPoints && {
      initialData: loaded.boardingPoints,
      initialDataUpdatedAt: 0,
    }),
  });
  const today = koreaToday();
  const tours = allTours.filter((tour) => !isPastTour(tour, today));
  const [filterOpen, setFilterOpen] = useState(false);

  const range = PRICE_RANGES.find((r) => r.key === price) ?? PRICE_RANGES[0];
  const keyword = q.trim().slice(0, 30).toLowerCase();

  const boardingOptions = useMemo(
    () =>
      [...new Set(boardingPoints.map((point) => point.place))].sort((a, b) =>
        a.localeCompare(b, "ko"),
      ),
    [boardingPoints],
  );
  const tourIdsAtBoarding = useMemo(
    () =>
      new Set(
        boardingPoints.filter((point) => point.place === boarding).map((point) => point.tour_id),
      ),
    [boarding, boardingPoints],
  );

  const matchingTours = tours.filter((tour) => {
    if (keyword && !`${tour.title} ${tour.region} ${tour.theme}`.toLowerCase().includes(keyword))
      return false;
    if (theme && tour.theme !== theme) return false;
    if (boarding !== "all" && !tourIdsAtBoarding.has(tour.id)) return false;
    if ("min" in range && (tour.price < range.min || tour.price > range.max)) return false;
    return true;
  });

  const filtered = matchingTours.filter((tour) => !date || tour.depart_date === date);
  const openCount = filtered.filter((tour) => canBookTour(tour, today)).length;
  const loadError = isError || (boarding !== "all" && boardingError);
  const selectedDate = parseDate(date);

  const availableDateStrings = [...new Set(matchingTours.map((tour) => tour.depart_date))].sort();
  const nearestUpcomingDate = availableDateStrings.find((tourDate) => tourDate > today);
  const selectedTours = date ? matchingTours.filter((tour) => tour.depart_date === date) : [];
  const nextDate = date
    ? availableDateStrings.find((tourDate) => tourDate > date && tourDate > today)
    : nearestUpcomingDate;

  const update = (
    patch: Partial<{
      q: string;
      date: string;
      theme: string;
      price: string;
      boarding: string;
      view: "list" | "calendar";
    }>,
  ) => navigate({ search: (prev) => ({ ...prev, ...patch }) });

  useEffect(() => {
    if (view === "calendar" && !date && nearestUpcomingDate) {
      void update({ date: nearestUpcomingDate });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, date, nearestUpcomingDate]);

  const activeCount = (theme ? 1 : 0) + (price !== "all" ? 1 : 0) + (boarding !== "all" ? 1 : 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-8 md:py-10">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <CollapsingTitle>투어 찾기</CollapsingTitle>
          <p className="mt-1.5 hidden text-sm text-muted-foreground md:block">
            출발일·승차지·테마·가격대를 조합해 실시간 잔여 좌석을 조회하세요.
          </p>
        </div>
        {!isLoading && !loadError && !boardingPointsLoading && (
          <p className="text-xs font-semibold text-muted-foreground tabular-nums">
            조회 노선 <span className="text-foreground">{filtered.length}</span>건 · 예약 가능{" "}
            <span className="text-primary">{openCount}</span>건
          </p>
        )}
      </div>

      {/* 통합 필터 콘솔 */}
      <div className="mt-3 space-y-3.5 md:mt-5 md:rounded-xl md:border md:border-border md:bg-card md:p-5 md:shadow-soft">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder="지역, 투어명, 테마 키워드 검색"
              maxLength={30}
              className="h-12 rounded-2xl border-0 bg-secondary pl-10 md:h-10 md:rounded-lg md:border md:bg-card md:pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden md:block">
              <TourDatePicker value={date} onChange={(value) => update({ date: value })} />
            </div>

            <Select
              value={boarding}
              onValueChange={(value) => update({ boarding: value, date: "" })}
            >
              <SelectTrigger
                className="min-w-0 flex-1 md:w-42 md:flex-none"
                aria-label="탑승지 필터"
              >
                <MapPin className="mr-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                <SelectValue placeholder="탑승지 전체" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">탑승지</SelectItem>
                {boardingOptions.map((place) => (
                  <SelectItem key={place} value={place}>
                    {place}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={price} onValueChange={(value) => update({ price: value })}>
              <SelectTrigger className="hidden w-38 md:flex" aria-label="가격대 필터">
                <SelectValue placeholder="전체 가격대" />
              </SelectTrigger>
              <SelectContent>
                {PRICE_RANGES.map((r) => (
                  <SelectItem key={r.key} value={r.key}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              className="relative shrink-0 gap-1.5 md:hidden"
              onClick={() => setFilterOpen(true)}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">상세</span>필터
              {activeCount > 0 && (
                <span className="ml-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums">
                  {activeCount}
                </span>
              )}
            </Button>

            <div
              className="grid shrink-0 grid-cols-2 rounded-lg border border-border bg-secondary/70 p-0.5"
              aria-label="보기 방식"
            >
              <Button
                type="button"
                size="sm"
                variant={view === "list" ? "default" : "ghost"}
                className="h-8 rounded-md px-3 shadow-none"
                aria-pressed={view === "list"}
                onClick={() => update({ view: "list" })}
              >
                <List aria-hidden="true" /> 목록
              </Button>
              <Button
                type="button"
                size="sm"
                variant={view === "calendar" ? "default" : "ghost"}
                className="h-8 rounded-md px-3 shadow-none"
                aria-pressed={view === "calendar"}
                onClick={() =>
                  update({ view: "calendar", date: date || nearestUpcomingDate || "" })
                }
              >
                <CalendarDays aria-hidden="true" /> 달력
              </Button>
            </div>
          </div>
        </div>

        {view === "list" && (
          <div className="md:hidden">
            <DateStrip
              tours={matchingTours}
              value={date}
              onChange={(value) => update({ date: value })}
            />
          </div>
        )}

        {/* 데스크톱 인라인 테마 탭 바 */}
        <div className="hidden flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 md:flex">
          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChip active={theme === ""} onClick={() => update({ theme: "" })}>
              전체 테마
            </FilterChip>
            {THEMES.map((t) => (
              <FilterChip key={t} active={theme === t} onClick={() => update({ theme: t })}>
                {t}
              </FilterChip>
            ))}
          </div>
          {(activeCount > 0 || q || date) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1 text-xs text-muted-foreground"
              onClick={() =>
                navigate({
                  search: { q: "", date: "", theme: "", price: "all", boarding: "all", view },
                })
              }
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              조건 초기화
            </Button>
          )}
        </div>

        {activeCount > 0 && (
          <ul className="flex flex-wrap gap-1.5 md:hidden">
            {theme && <ActiveFilterChip label={theme} onRemove={() => update({ theme: "" })} />}
            {price !== "all" && (
              <ActiveFilterChip label={range.label} onRemove={() => update({ price: "all" })} />
            )}
            {boarding !== "all" && (
              <ActiveFilterChip
                label={`탑승 ${boarding}`}
                onRemove={() => update({ boarding: "all", date: "" })}
              />
            )}
          </ul>
        )}
      </div>

      <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[82vh] w-full max-w-md overflow-y-auto rounded-t-2xl"
        >
          <SheetHeader>
            <SheetTitle>상세 조건 필터</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-5">
            <section>
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                테마 선택
              </h2>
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
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                가격대 선택
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRICE_RANGES.map((r) => (
                  <FilterChip
                    key={r.key}
                    active={price === r.key}
                    onClick={() => update({ price: r.key })}
                  >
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
              적용하기
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {!isLoading &&
        !boardingPointsLoading &&
        !loadError &&
        !tours.some((tour) => canBookTour(tour, today)) && (
          <div className="mt-5">
            <GroupTripPrompt />
          </div>
        )}

      {loadError ? (
        <TourLoadError
          retry={() => {
            if (isError) void refetch();
            if (boardingError) void retryBoarding();
          }}
        />
      ) : isLoading || boardingPointsLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : view === "calendar" ? (
        <CalendarTourView
          allMatchingTours={matchingTours}
          selectedDate={selectedDate}
          selectedTours={selectedTours}
          nextDate={nextDate}
          onSelect={(value) => update({ date: value })}
        />
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-border bg-card py-16 text-center">
          <p className="font-semibold text-foreground">선택하신 조건에 맞는 투어가 없어요.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            검색어나 출발일·탑승지 조건을 넓혀서 다시 조회해 보세요.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() =>
              navigate({
                search: { q: "", date: "", theme: "", price: "all", boarding: "all", view: "list" },
              })
            }
          >
            전체 조건 초기화
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-2 divide-y divide-border md:hidden">
            {filtered.map((tour) => (
              <TourListItem key={tour.id} tour={tour} />
            ))}
          </div>
          <div className="mt-6 hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        </>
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
  allMatchingTours,
  selectedDate,
  selectedTours,
  nextDate,
  onSelect,
}: {
  allMatchingTours: Tour[];
  selectedDate: Date | undefined;
  selectedTours: Tour[];
  nextDate: string | undefined;
  onSelect: (value: string) => void;
}) {
  const today = parseISO(koreaToday());
  const [month, setMonth] = useState<Date>(() => selectedDate || startOfMonth(today));

  useEffect(() => {
    if (selectedDate) {
      setMonth(startOfMonth(selectedDate));
    }
  }, [selectedDate]);

  const dateStatuses = useMemo(() => {
    const map = new Map<string, TourStage>();
    const priority: Record<TourStage, number> = {
      almostFull: 5,
      confirmed: 4,
      likely: 3,
      recruiting: 2,
      closed: 1,
    };
    allMatchingTours.forEach((tour) => {
      const dateStr = tour.depart_date;
      const status = getTourStage(tour);
      const existing = map.get(dateStr);

      if (!existing || priority[status] > priority[existing]) {
        map.set(dateStr, status);
      }
    });
    return map;
  }, [allMatchingTours]);

  const modifiers = useMemo(() => {
    const groups: Record<TourStage, Date[]> = {
      almostFull: [],
      confirmed: [],
      likely: [],
      recruiting: [],
      closed: [],
    };
    dateStatuses.forEach((status, dateStr) => {
      const d = parseISO(dateStr);
      if (isValid(d)) groups[status].push(d);
    });
    return {
      ...groups,
      past: { before: today },
    };
  }, [dateStatuses, today]);

  const selectedLabel = selectedDate
    ? format(selectedDate, "M월 d일 EEEE", { locale: ko })
    : "선택한 날짜";

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(19rem,23rem)_1fr]">
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card p-3 shadow-soft sm:p-4">
        <Calendar
          mode="single"
          selected={selectedDate}
          month={month}
          onMonthChange={setMonth}
          onSelect={(value) => value && onSelect(format(value, "yyyy-MM-dd"))}
          locale={ko}
          modifiers={modifiers}
          modifiersClassNames={{ past: "opacity-35" }}
          components={{ DayButton: TourCalendarDayButton }}
          className="pointer-events-auto w-full bg-transparent p-1 [--cell-size:clamp(2.15rem,11vw,2.75rem)] sm:p-2"
          classNames={{
            root: "w-full",
            month: "w-full",
            months: "w-full",
            day: "aspect-square w-full",
          }}
        />

        <div className="mt-4 space-y-2 border-t border-border pt-3.5 px-2">
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            운행 상태 범례
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            <LegendItem color="bg-destructive" label={TOUR_STAGE_LABEL.almostFull} />
            <LegendItem color="bg-stage-confirmed" label={TOUR_STAGE_LABEL.confirmed} />
            <LegendItem color="bg-stage-likely" label={TOUR_STAGE_LABEL.likely} />
            <LegendItem color="bg-stage-recruiting" label={TOUR_STAGE_LABEL.recruiting} />
            <LegendItem color="bg-muted-foreground/60" label={TOUR_STAGE_LABEL.closed} />
          </div>
        </div>
      </div>

      <section className="min-w-0" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3 border-b border-border pb-3">
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">{selectedLabel} 출발 일정</h2>
          {selectedTours.length > 0 && (
            <span className="shrink-0 rounded bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">
              {selectedTours.length}개 노선
            </span>
          )}
        </div>
        {selectedTours.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {selectedTours.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-card px-5 py-12 text-center">
            <CalendarDays className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 font-semibold text-foreground">
              이 날짜에는 예정된 출발 노선이 없어요.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              달력에서 상태 점이 표시된 다른 날짜를 선택해 주세요.
            </p>
            {nextDate && (
              <Button
                type="button"
                variant="outline"
                className="mt-5"
                onClick={() => onSelect(nextDate)}
              >
                가장 가까운 다음 출발일로 이동
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      <span className={cn("size-2 rounded-full", color)} aria-hidden="true" />
      {label}
    </div>
  );
}

function TourCalendarDayButton(props: React.ComponentProps<typeof CalendarDayButton>) {
  const { almostFull, confirmed, likely, recruiting, closed } = props.modifiers;

  let dotColor = "";
  if (almostFull) dotColor = "after:bg-destructive";
  else if (confirmed) dotColor = "after:bg-stage-confirmed";
  else if (likely) dotColor = "after:bg-stage-likely";
  else if (recruiting) dotColor = "after:bg-stage-recruiting";
  else if (closed) dotColor = "after:bg-muted-foreground/60";

  return (
    <CalendarDayButton
      {...props}
      className={
        dotColor
          ? cn(
              "relative after:absolute after:bottom-1 after:left-1/2 after:size-2 after:-translate-x-1/2 after:rounded-full data-[selected-single=true]:after:ring-1 data-[selected-single=true]:after:ring-primary-foreground",
              dotColor,
            )
          : undefined
      }
    />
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
          ? "cursor-pointer rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-2xs"
          : "cursor-pointer rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary"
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
        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-primary/20 bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent/80"
      >
        {label}
        <X className="h-3 w-3" aria-hidden="true" />
        <span className="sr-only">{label} 필터 해제</span>
      </button>
    </li>
  );
}
