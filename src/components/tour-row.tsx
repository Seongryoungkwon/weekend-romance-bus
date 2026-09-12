import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { TourCard } from "@/components/tour-card";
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
    <section className="py-7 first:pt-2 sm:py-9">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        <Link
          to="/tours"
          search={search}
          className="inline-flex shrink-0 items-center gap-0.5 text-sm font-medium text-primary"
        >
          전체보기
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="scrollbar-hide -mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-5 sm:mx-0 sm:px-0">
        {tours.map((tour) => (
          <div key={tour.id} className="w-[82%] max-w-[21rem] shrink-0 snap-start sm:w-[20rem]">
            <TourCard tour={tour} />
          </div>
        ))}
      </div>
    </section>
  );
}