import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import { CalendarDays, Pause, Play, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, formatPrice } from "@/lib/format";
import { getTourStage, TOUR_STAGE_COLOR, TOUR_STAGE_LABEL } from "@/lib/tour-stage";
import type { Tour } from "@/lib/tours";

const AUTOPLAY_MS = 4500;

/** 히어로 경계에서 지금 주목할 투어를 보여주는 스와이프 캐러셀. */
export function WeekendCarousel({ tours }: { tours: Tour[] }) {
  const hasMultiple = tours.length > 1;
  const [emblaRef, embla] = useEmblaCarousel({
    loop: hasMultiple,
    align: "start",
    containScroll: "trimSnaps",
  });
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!hasMultiple || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false);
    }
  }, [hasMultiple]);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    onSelect();
    embla.on("select", onSelect);
    embla.on("reInit", onSelect);
    return () => {
      embla.off("select", onSelect);
      embla.off("reInit", onSelect);
    };
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    const stop = () => setPlaying(false);
    embla.on("pointerDown", stop);
    return () => {
      embla.off("pointerDown", stop);
    };
  }, [embla]);

  useEffect(() => {
    if (!embla || !playing || !hasMultiple) return;
    const timer = window.setInterval(() => embla.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [embla, hasMultiple, playing]);

  const stopOnTap = useCallback(() => setPlaying(false), []);

  if (tours.length === 0) return null;

  return (
    <section aria-labelledby="featured-tours-title" className="px-4">
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2
              id="featured-tours-title"
              className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl"
            >
              추천 여행
            </h2>
          </div>

          {hasMultiple && (
            <div className="flex items-center gap-2">
              <p
                className="text-xs font-semibold text-muted-foreground tabular-nums"
                aria-live="polite"
              >
                <span className="text-foreground">{selected + 1}</span> / {tours.length}
              </p>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? "자동 넘기기 멈추기" : "자동 넘기기 시작"}
                className="h-11 w-11 rounded-full"
              >
                {playing ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          )}
        </div>

        <div className="overflow-hidden" ref={emblaRef}>
          <div className="-ml-3 flex touch-pan-y">
            {tours.map((tour, i) => {
              const stage = getTourStage(tour);
              return (
                <div
                  key={tour.id}
                  className="min-w-0 shrink-0 grow-0 basis-[88%] pl-3 sm:basis-[49%] lg:basis-[33.333%]"
                >
                  <Link
                    to="/tours/$tourId"
                    params={{ tourId: tour.id }}
                    onClick={stopOnTap}
                    className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-navy"
                  >
                    <img
                      src={tour.cover_image}
                      alt={`${tour.title} 대표 사진`}
                      loading={i < 2 ? "eager" : "lazy"}
                      width={800}
                      height={500}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="photo-overlay absolute inset-0" />

                    <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-card/95 px-2.5 py-1 text-xs font-bold text-foreground">
                        {tour.region} · {tour.theme}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-extrabold ${TOUR_STAGE_COLOR[stage].solid}`}
                      >
                        {TOUR_STAGE_LABEL[stage]}
                      </span>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                      <p className="inline-flex items-center gap-1 text-sm font-semibold text-white tabular-nums">
                        <CalendarDays className="h-3 w-3" aria-hidden="true" />
                        {formatDate(tour.depart_date)} 출발
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-2xl font-extrabold leading-snug break-keep">
                        {tour.title}
                      </h3>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2 border-t border-white/15 pt-1.5 tabular-nums">
                        <span className="inline-flex items-center gap-1 text-sm text-white/90">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          잔여 {tour.remaining_seats}석
                        </span>
                        <span className="text-lg font-extrabold">{formatPrice(tour.price)}</span>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {hasMultiple && (
          <div className="mt-1 flex justify-center">
            {tours.map((tour, i) => (
              <button
                key={tour.id}
                type="button"
                aria-label={`${i + 1}번째 투어 보기`}
                onClick={() => {
                  setPlaying(false);
                  embla?.scrollTo(i);
                }}
                className="group flex h-11 min-w-8 cursor-pointer items-center justify-center px-1"
              >
                <span
                  aria-hidden="true"
                  className={
                    i === selected
                      ? "h-1.5 w-6 rounded-full bg-primary transition-all"
                      : "h-1.5 w-1.5 rounded-full bg-border transition-all group-hover:bg-muted-foreground/50"
                  }
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
