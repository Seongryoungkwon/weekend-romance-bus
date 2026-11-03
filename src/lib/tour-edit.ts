import { SEAT_MAX } from "@/lib/tour-create";

export type TourEditDraft = {
  title: string;
  price: number;
  totalSeats: number;
  departDate: string;
  minDepartureCount: number;
  status: "open" | "closed";
};

/** 이미 예약된 좌석 수 (전체 - 잔여) */
export function bookedSeats(totalSeats: number, remainingSeats: number): number {
  return Math.max(0, totalSeats - remainingSeats);
}

/** 투어 수정 입력 검증. 문제가 없으면 빈 배열. */
export function validateTourEdit(draft: TourEditDraft, booked: number, today: string): string[] {
  const errors: string[] = [];
  if (!draft.title.trim()) errors.push("제목을 입력해 주세요.");
  if (!Number.isInteger(draft.price) || draft.price <= 0) errors.push("가격을 입력해 주세요.");
  if (!Number.isInteger(draft.totalSeats) || draft.totalSeats < 1 || draft.totalSeats > SEAT_MAX)
    errors.push(`좌석수는 1~${SEAT_MAX}석 사이로 입력해 주세요.`);
  else if (draft.totalSeats < booked)
    errors.push(`이미 ${booked}석이 예약돼 있어 그보다 적게 줄일 수 없어요.`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.departDate)) errors.push("출발일을 입력해 주세요.");
  else if (draft.departDate < today) errors.push("오늘 이전 날짜로 바꿀 수 없어요.");
  if (!Number.isInteger(draft.minDepartureCount) || draft.minDepartureCount < 0 || draft.minDepartureCount > draft.totalSeats)
    errors.push("최소 출발 인원은 0명 이상, 좌석수 이하로 입력해 주세요.");
  if (draft.status === "open" && draft.totalSeats - booked <= 0)
    errors.push("남은 좌석이 없어 모집을 다시 열 수 없어요. 좌석수를 늘려 주세요.");
  return errors;
}
