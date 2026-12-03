import { useEffect, useState } from "react";
import { Flame, Timer, Users } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { countdownLabel, specialInfo, type SpecialSource } from "@/lib/special-offer";

/** "오픈특가 · 선착순 n명 한정" 배지 묶음 */
export function SpecialBadges({
  tour,
  compact = false,
}: {
  tour: SpecialSource;
  compact?: boolean;
}) {
  const info = specialInfo(tour);
  if (!info.active) return null;

  return (
    <>
      <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2 py-0.5 text-[11px] font-semibold text-navy-foreground tabular-nums">
        <Flame className="h-3 w-3 text-sunset" aria-hidden="true" />
        오픈특가
        {info.discountPercent > 0 && ` ${info.discountPercent}%`}
      </span>
      {info.limitCount !== null && info.limitCount > 0 && (
        <span className="inline-flex items-center gap-1 rounded-md border border-primary/15 bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground tabular-nums">
          <Users className="h-3 w-3" aria-hidden="true" />
          선착순 {info.limitCount}명
        </span>
      )}
      {info.endsAt && <SpecialCountdown endsAt={info.endsAt} compact={compact} />}
    </>
  );
}

/** "마감까지 HH:MM:SS" 실시간 카운트다운 */
export function SpecialCountdown({
  endsAt,
  compact = false,
}: {
  endsAt: string;
  compact?: boolean;
}) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setLabel(countdownLabel(endsAt, Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);

  if (!label) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-destructive/20 bg-destructive/10 px-2 py-0.5 font-semibold text-destructive tabular-nums ${
        compact ? "text-[11px]" : "text-xs"
      }`}
    >
      <Timer className="h-3 w-3" aria-hidden="true" />
      마감 {label}
    </span>
  );
}

/** 정가 취소선 + 특가 강조 가격 */
export function SpecialPriceLine({
  tour,
  size = "md",
}: {
  tour: SpecialSource;
  size?: "sm" | "md" | "lg";
}) {
  const info = specialInfo(tour);
  const priceClass = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";

  return (
    <span className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
      {info.active && info.discountPercent > 0 && (
        <span className="text-sm font-bold text-destructive">{info.discountPercent}%</span>
      )}
      <span className={`${priceClass} font-bold tracking-tight text-foreground`}>
        {formatPrice(tour.price)}
      </span>
      {info.active && info.listPrice > 0 && (
        <span className="text-xs text-muted-foreground line-through">
          {formatPrice(info.listPrice)}
        </span>
      )}
    </span>
  );
}
