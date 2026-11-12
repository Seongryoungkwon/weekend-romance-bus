import { Footprints } from "lucide-react";
import { isWalkingLevel, WALKING_LEVEL_HINT, WALKING_LEVEL_LABEL, WALKING_LEVELS } from "@/lib/reviews";

/** 체력 부담 안내: 걷기 정도를 3단계 막대로 보여줍니다. 정보가 없으면 숨깁니다. */
export function WalkingInfoCard({ level, distance, note }: { level: string; distance: string; note: string }) {
  if (!isWalkingLevel(level)) return null;
  const step = WALKING_LEVELS.indexOf(level) + 1;
  return (
    <section className="rounded-2xl border-l-4 border-forest bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-1.5 text-lg font-bold">
        <Footprints className="h-5 w-5 text-forest" aria-hidden="true" />
        체력 부담 안내
      </h2>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex gap-1" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`h-3 w-8 rounded-full ${n <= step ? "bg-forest" : "bg-secondary"}`} />
          ))}
        </div>
        <span className="text-lg font-bold">{WALKING_LEVEL_LABEL[level]}</span>
      </div>
      {distance && <p className="mt-2 text-base">총 걷는 거리 {distance}</p>}
      <p className="mt-1 text-sm text-muted-foreground">{WALKING_LEVEL_HINT[level]}</p>
      {note && <p className="mt-3 rounded-xl bg-secondary p-3 text-sm">{note}</p>}
    </section>
  );
}
