import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import { CalendarDays, Pause, Play, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate, formatPrice, isAlmostFull } from "@/lib/format";
import { reservedCount, type Tour } from "@/lib/tours";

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
      <div className="rounded-2xl border border-border bg-card p-4 shadow-lift sm:p-5">
        <div className="mb-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="h-4 w-1 rounded-full bg-primary" aria-hidden="true" />
            <h2
              id="featured-tours-title"
              className="text-sm font-bold tracking-tight text-foreground sm:text-base"
            >
              이번 주 핵심 추천 노선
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
                className="h-7 w-7 rounded-md"
              >
                {playing ? (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Button>
            </div>
          )}
        </div>

        <div className="overflow-hidden" ref={emblaRef}>
          <div className="-ml-3 flex touch-pan-y">
            {tours.map((tour, i) => {
              const almostFull = isAlmostFull(tour.remaining_seats, tour.status);
              const confirmed = reservedCount(tour) >= tour.min_departure_count;
              return (
                <div
                  key={tour.id}
                  className="min-w-0 shrink-0 grow-0 basis-[88%] pl-3 sm:basis-[49%] lg:basis-[33.333%]"
                >
                  <Link
                    to="/tours/$tourId"
                    params={{ tourId: tour.id }}
                    onClick={stopOnTap}
                    className="group relative block aspect-[16/10] overflow-hidden rounded-xl border border-border/60 bg-navy"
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
                      <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                        {tour.region} · {tour.theme}
                      </span>
                      {almostFull ? (
                        <span className="rounded bg-destructive px-2 py-0.5 text-[11px] font-semibold text-destructive-foreground tabular-nums">
                          잔여 {tour.remaining_seats}석
                        </span>
                      ) : confirmed ? (
                        <span className="rounded bg-forest px-2 py-0.5 text-[11px] font-semibold text-forest-foreground">
                          출발확정
                        </span>
                      ) : null}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-white/80 tabular-nums">
                        <CalendarDays className="h-3 w-3" aria-hidden="true" />
                        {formatDate(tour.depart_date)} 출발
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-bold tracking-tight">
                        {tour.title}
                      </h3>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2 border-t border-white/15 pt-1.5 tabular-nums">
                        <span className="inline-flex items-center gap-1 text-xs text-white/80">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          잔여 {tour.remaining_seats}석
                        </span>
                        <span className="text-sm font-bold">{formatPrice(tour.price)}</span>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {hasMultiple && (
          <div className="mt-3 flex justify-center gap-1.5">
            {tours.map((tour, i) => (
              <button
                key={tour.id}
                type="button"
                aria-label={`${i + 1}번째 투어 보기`}
                onClick={() => {
                  setPlaying(false);
                  embla?.scrollTo(i);
                }}
                className={
                  i === selected
                    ? "h-1.5 w-6 cursor-pointer rounded-full bg-primary transition-all"
                    : "h-1.5 w-1.5 cursor-pointer rounded-full bg-border transition-all hover:bg-muted-foreground/50"
                }
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
