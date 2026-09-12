import { queryOptions } from "@tanstack/react-query";
import { getSocialTourStats } from "@/lib/social.functions";

/** 소셜/혼행 전용 회차에서 익명 집계 용도로만 받는 항목 */
export const AGE_GROUPS = [
  { value: "", label: "선택 안 함" },
  { value: "10s", label: "10대" },
  { value: "20s", label: "20대" },
  { value: "30s", label: "30대" },
  { value: "40s", label: "40대" },
  { value: "50s", label: "50대" },
  { value: "60s+", label: "60대 이상" },
] as const;

export const GENDERS = [
  { value: "", label: "선택 안 함" },
  { value: "male", label: "남" },
  { value: "female", label: "여" },
  { value: "na", label: "응답안함" },
] as const;

export const SOCIAL_NOTICE =
  "이 정보는 이번 모임의 분위기를 소개하는 용도로 익명 집계되며, 다른 참가자에게 개인별로 공개되지 않습니다.";

export const SOCIAL_MIN_PEOPLE = 5;

export function ageGroupLabel(value: string) {
  return AGE_GROUPS.find((a) => a.value === value)?.label ?? "선택 안 함";
}

export function genderLabel(value: string) {
  return GENDERS.find((g) => g.value === value)?.label ?? "선택 안 함";
}

export type SocialStats = {
  social: boolean;
  ready: boolean;
  people: number;
  ages?: Record<string, number>;
  male?: number;
  female?: number;
  unknown?: number;
};

export const socialStatsQuery = (tourId: string) =>
  queryOptions({
    queryKey: ["social-stats", tourId],
    queryFn: async (): Promise<SocialStats> => {
      const { data, error } = await supabase.rpc("social_tour_stats", { p_tour_id: tourId });
      if (error) throw new Error(error.message);
      return (data ?? { social: false, ready: false, people: 0 }) as unknown as SocialStats;
    },
  });

/** "20~30대 위주" 처럼 사람이 읽기 쉬운 나이대 문구 */
export function ageSummary(ages: Record<string, number> | undefined) {
  const entries = Object.entries(ages ?? {}).filter(([, n]) => n > 0);
  if (entries.length === 0) return "";
  const order = AGE_GROUPS.map((a) => a.value).filter(Boolean);
  const top = [...entries].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
  const sorted = order.filter((v) => top.includes(v));
  const labels = sorted.map((v) => ageGroupLabel(v).replace("대 이상", "대"));
  if (labels.length === 0) return "";
  if (labels.length === 1) return `${labels[0]} 위주`;
  return `${labels[0]?.replace("대", "")}~${labels[1]} 위주`;
}

/** "성비 약 50:50" 문구 (응답한 사람만 기준, 한쪽만 있으면 비율 대신 문구로) */
export function genderSummary(male = 0, female = 0) {
  const answered = male + female;
  if (answered === 0) return "";
  const m = Math.round((male / answered) * 10) * 10;
  return `성비 약 ${m}:${100 - m}`;
}
