import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { TourCard } from "@/components/tour-card";
import { themeColor } from "@/lib/theme-color";
import type { Tour } from "@/lib/tours";

type TourSearch = { q: string; date: string; theme: string; price: string };

export function TourRow({
  title,
  description,
  tours,
  search,
}: {
  title: string;
  description?: string;
  tours: Tour[];
  search: TourSearch;
}) {
  if (tours.length === 0) return null;

  return (
    <section className="border-t border-border/70 py-7 first:border-t-0 first:pt-2 sm:py-9">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`h-5 w-1.5 shrink-0 rounded-full ${themeColor(search.theme).dot}`}
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">{title}</h2>
            <span className="rounded bg-secondary px-1.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {tours.length}
            </span>
          </div>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{description}</p>
          )}
        </div>
        <Link
          to="/tours"
          search={search}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
        >
          전체보기
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="scrollbar-hide -mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {tours.slice(0, 6).map((tour) => (
          <div
            key={tour.id}
            className="w-[82%] max-w-[21rem] shrink-0 snap-start sm:w-auto sm:max-w-none"
          >
            <TourCard tour={tour} />
          </div>
        ))}
      </div>
    </section>
  );
}
