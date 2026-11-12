import { z } from "zod";

export const WALKING_LEVELS = ["easy", "moderate", "active"] as const;
export type WalkingLevel = (typeof WALKING_LEVELS)[number];

export const WALKING_LEVEL_LABEL: Record<WalkingLevel, string> = {
  easy: "편안한 걷기",
  moderate: "보통 걷기",
  active: "활동적인 걷기",
};

export const WALKING_LEVEL_HINT: Record<WalkingLevel, string> = {
  easy: "평지 위주라 어르신·아이와 함께하셔도 편해요.",
  moderate: "완만한 오르막이 조금 있어요. 편한 운동화를 권해요.",
  active: "오르막·계단이 꽤 있어요. 걷기에 자신 있는 분께 권해요.",
};

export function isWalkingLevel(v: string): v is WalkingLevel {
  return (WALKING_LEVELS as readonly string[]).includes(v);
}

export const REVIEW_ERRORS = {
  NOT_PAID: "결제를 마친 예약만 후기를 남길 수 있어요.",
  NOT_YET: "후기는 여행을 다녀오신 다음 날부터 남길 수 있어요.",
  DUPLICATE: "이 예약으로는 이미 후기를 남기셨어요.",
} as const;

/** 후기 작성 가능 여부. today/departDate는 YYYY-MM-DD(한국 날짜). */
export function reviewEligibility(
  r: { status: string; payment_status: string },
  departDate: string,
  today: string,
): { ok: true } | { ok: false; reason: string } {
  if (r.status !== "confirmed" || r.payment_status !== "paid") return { ok: false, reason: REVIEW_ERRORS.NOT_PAID };
  if (departDate >= today) return { ok: false, reason: REVIEW_ERRORS.NOT_YET };
  return { ok: true };
}

export function summarizeRatings(ratings: number[]): { count: number; average: number } {
  if (ratings.length === 0) return { count: 0, average: 0 };
  const sum = ratings.reduce((a, b) => a + b, 0);
  return { count: ratings.length, average: Math.round((sum / ratings.length) * 10) / 10 };
}

export const reviewContentSchema = z.object({
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(5, "후기를 5자 이상 적어 주세요.").max(1000),
});

export function koreaToday(now = new Date()): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}
