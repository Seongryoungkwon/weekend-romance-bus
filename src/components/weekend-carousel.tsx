import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { Pause, Play } from "lucide-react";
import { TourCard } from "@/components/tour-card";
import type { Tour } from "@/lib/tours";

const AUTOPLAY_MS = 4000;

/** 가운데 카드가 크게 보이고 양옆이 살짝 잘려 보이는 스와이프 캐러셀. */
export function WeekendCarousel({ tours }: { tours: Tour[] }) {
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, align: "center", containScroll: false });
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(true);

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
    if (!embla || !playing) return;
    const timer = window.setInterval(() => embla.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [embla, playing]);

  const stopOnTap = useCallback(() => setPlaying(false), []);

  if (tours.length === 0) return null;

  return (
    <div className="mt-6">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {tours.map((tour, i) => (
            <div
              key={tour.id}
              onClick={stopOnTap}
              className="min-w-0 shrink-0 grow-0 basis-[78%] px-2 sm:basis-[46%] lg:basis-[30%]"
            >
              <div
                className={
                  i === selected
                    ? "scale-100 opacity-100 transition-all duration-300"
                    : "scale-95 opacity-70 transition-all duration-300"
                }
              >
                <TourCard tour={tour} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "자동 넘기기 멈추기" : "자동 넘기기 시작"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-muted"
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>
        <p className="text-sm font-medium tabular-nums text-muted-foreground" aria-live="polite">
          <span className="text-foreground">{selected + 1}</span> / {tours.length}
        </p>
        <div className="flex gap-1.5">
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
                i === selected ? "h-2 w-5 rounded-full bg-primary" : "h-2 w-2 rounded-full bg-muted"
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
