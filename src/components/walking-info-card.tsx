import { Footprints } from "lucide-react";
import {
  isWalkingLevel,
  WALKING_LEVEL_HINT,
  WALKING_LEVEL_LABEL,
  WALKING_LEVELS,
} from "@/lib/reviews";

/** 체력 부담 안내: 걷기 정도를 3단계 막대로 보여줍니다. 정보가 없으면 숨깁니다. */
export function WalkingInfoCard({
  level,
  distance,
  note,
}: {
  level: string;
  distance: string;
  note: string;
}) {
  if (!isWalkingLevel(level)) return null;
  const step = WALKING_LEVELS.indexOf(level) + 1;
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-1.5 text-base font-bold">
          <Footprints className="h-4.5 w-4.5 text-forest" aria-hidden="true" />
          활동량 · 도보 강도
        </h2>
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-2 w-7 rounded-full ${n <= step ? "bg-forest" : "bg-secondary"}`}
              />
            ))}
          </div>
          <span className="text-sm font-bold text-foreground">{WALKING_LEVEL_LABEL[level]}</span>
        </div>
      </div>
      {distance && (
        <p className="mt-2 text-sm font-semibold text-foreground tabular-nums">
          예상 도보 거리: {distance}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{WALKING_LEVEL_HINT[level]}</p>
      {note && (
        <p className="mt-3 rounded-lg bg-secondary/65 p-3 text-xs text-foreground sm:text-sm">
          {note}
        </p>
      )}
    </section>
  );
}
