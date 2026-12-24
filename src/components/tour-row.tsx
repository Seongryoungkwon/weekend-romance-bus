import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { TourListItem } from "@/components/tour-list-item";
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
    <section className="py-5 first:pt-2 md:py-9">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`h-5 w-1.5 shrink-0 rounded-full ${themeColor(search.theme).dot}`}
              aria-hidden="true"
            />
            <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h2>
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

      <div className="mt-1 divide-y divide-border md:hidden">
        {tours.slice(0, 6).map((tour) => (
          <TourListItem key={tour.id} tour={tour} />
        ))}
      </div>
      <div className="mt-4 hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
        {tours.slice(0, 6).map((tour) => (
          <TourCard key={tour.id} tour={tour} />
        ))}
      </div>
    </section>
  );
}
