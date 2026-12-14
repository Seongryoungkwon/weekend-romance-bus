import { z } from "zod";
import { normalizeReservationNumber } from "@/lib/reservation-number";

export const IDENTITY_ERROR = "예약번호와 연락처를 다시 확인해 주세요.";

export function normalizePhone(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

export function matchesReservationPhone(
  reservation: { phone: string; traveler_phone: string | null },
  phone: string,
): boolean {
  const normalized = normalizePhone(phone);
  return normalized.length >= 9 &&
    [reservation.phone, reservation.traveler_phone].some((value) => normalizePhone(value) === normalized);
}

export const UNPAID_IDENTITY_ERROR = "결제를 완료한 예약으로만 혜택을 확인할 수 있어요.";

/** 혜택·초대 조회는 결제가 끝나고 취소되지 않은 예약으로만 본인확인합니다. */
export function isPaidActiveReservation(reservation: { status: string; payment_status: string }): boolean {
  return reservation.payment_status === "paid" && reservation.status !== "cancelled";
}

export function maskRewardName(name: string): string {
  const chars = Array.from(name.trim());
  if (chars.length <= 1) return chars.length ? "*" : "";
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

const identitySchema = z.object({
  reservationNumber: z.string().trim().min(4).max(40).transform(normalizeReservationNumber),
  phone: z.string().trim().max(30).regex(/^[\d\s-]+$/)
    .transform(normalizePhone).refine((value) => value.length >= 9 && value.length <= 15),
});

export function parseRewardIdentity(input: unknown) {
  const result = identitySchema.safeParse(input);
  if (!result.success) throw new Error(IDENTITY_ERROR);
  return result.data;
}