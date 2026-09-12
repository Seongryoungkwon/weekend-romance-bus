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
    <section className="rounded-2xl border-l-4 border-primary bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-1.5 text-xl font-bold">
        <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
        이번 모임 분위기
      </h2>
      {ready && parts.length > 0 ? (
        <>
          <p className="mt-3 text-2xl font-bold text-primary">{parts.join(" · ")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            현재 {data?.people}명이 함께해요. 참가자 개인 정보는 공개되지 않고, 익명으로 집계한 구성만 보여드려요.
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          아직 모집 중이라 구성 정보가 준비 중이에요. (예약 {SOCIAL_MIN_PEOPLE}명 이상부터 공개돼요.)
        </p>
      )}
    </section>
  );
}
