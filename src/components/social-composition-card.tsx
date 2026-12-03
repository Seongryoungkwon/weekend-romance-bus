import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { ageSummary, genderSummary, socialStatsQuery, SOCIAL_MIN_PEOPLE } from "@/lib/social";

/**
 * 소셜/혼행 전용 회차의 참가자 구성 안내.
 * 개인별 정보는 절대 노출하지 않고, 예약 인원이 5명 이상일 때만 익명 집계를 보여줍니다.
 */
export function SocialCompositionCard({ tourId }: { tourId: string }) {
  const { data } = useQuery(socialStatsQuery(tourId));

  const ready = Boolean(data?.ready);
  const ages = ready ? ageSummary(data?.ages) : "";
  const ratio = ready ? genderSummary(data?.male ?? 0, data?.female ?? 0) : "";
  const parts = [ages, ratio].filter(Boolean);

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-base font-bold sm:text-lg">
          <Sparkles className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
          소셜 회차 참가자 익명 구성
        </h2>
        <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
          익명 통계
        </span>
      </div>
      {ready && parts.length > 0 ? (
        <>
          <p className="mt-3 text-xl font-bold text-primary tabular-nums">{parts.join(" · ")}</p>
          <p className="mt-1.5 text-xs text-muted-foreground sm:text-sm">
            현재 {data?.people}명이 함께합니다. 개인 식별 정보는 공개되지 않으며 익명 집계 현황만
            안내됩니다.
          </p>
        </>
      ) : (
        <p className="mt-2.5 text-xs text-muted-foreground sm:text-sm">
          참가 인원이 {SOCIAL_MIN_PEOPLE}명 이상 모이면 연령대·성비 익명 통계가 표시됩니다.
        </p>
      )}
    </section>
  );
}
