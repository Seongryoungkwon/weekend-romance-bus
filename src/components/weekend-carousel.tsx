import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import useEmblaCarousel from "embla-carousel-react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import type { Tour } from "@/lib/tours";

const AUTOPLAY_MS = 4000;

/** 히어로 경계에서 지금 주목할 투어를 보여주는 스와이프 캐러셀. */
export function WeekendCarousel({ tours }: { tours: Tour[] }) {
  const hasMultiple = tours.length > 1;
  const [emblaRef, embla] = useEmblaCarousel({
    loop: hasMultiple,
    align: "center",
    containScroll: hasMultiple ? false : "trimSnaps",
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

  // 사용자가 직접 넘기거나 탭하면 자동 재생을 멈춥니다.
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
    <section aria-labelledby="featured-tours-title">
      <div className="mb-3 flex items-center justify-between px-4 sm:px-2">
        <h2 id="featured-tours-title" className="text-lg font-bold text-background drop-shadow-sm">
          지금 주목할 투어
        </h2>
      </div>
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {tours.map((tour, i) => (
            <div
              key={tour.id}
              className="min-w-0 shrink-0 grow-0 basis-[84%] px-2 sm:basis-[48%] lg:basis-[34%]"
            >
              <div
                className={
                  i === selected
                    ? "scale-100 opacity-100 transition-all duration-300"
                    : "scale-95 opacity-80 transition-all duration-300"
                }
              >
                <Link
                  to="/tours/$tourId"
                  params={{ tourId: tour.id }}
                  onClick={stopOnTap}
                  className="group relative block aspect-[16/9] overflow-hidden rounded-2xl bg-card shadow-lift"
                >
                  <img
                    src={tour.cover_image}
                    alt={`${tour.title} 대표 사진`}
                    loading={i === 0 ? "eager" : "lazy"}
                    width={800}
                    height={450}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/90 via-foreground/55 to-transparent px-4 pb-4 pt-12 text-background">
                    <h3 className="truncate text-lg font-bold">{tour.title}</h3>
                    <p className="mt-1 text-sm font-semibold">{formatPrice(tour.price)} / 1인</p>
                  </div>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {hasMultiple && <div className="mt-3 flex items-center justify-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "자동 넘기기 멈추기" : "자동 넘기기 시작"}
          className="h-9 w-9 rounded-full shadow-soft"
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </Button>
        <p className="text-sm font-medium tabular-nums text-muted-foreground" aria-live="polite">
          <span className="text-foreground">{selected + 1}</span> / {tours.length}
        </p>
        <div className="flex gap-1.5">
          {tours.map((tour, i) => (
            <Button
              key={tour.id}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`${i + 1}번째 투어 보기`}
              onClick={() => {
                setPlaying(false);
                embla?.scrollTo(i);
              }}
              className={
                i === selected
                  ? "h-5 w-7 rounded-full p-0 after:h-2 after:w-5 after:rounded-full after:bg-primary"
                  : "h-5 w-5 rounded-full p-0 after:h-2 after:w-2 after:rounded-full after:bg-muted"
              }
            />
          ))}
        </div>
      </div>}
    </section>
  );
}
