export const SEAT_MIN = 1;
export const SEAT_MAX = 100;

export type NewTourDraft = {
  title: string;
  region: string;
  price: number;
  totalSeats: number;
  dates: string[];
  boardingPlaces: string[];
};

/** 투어 등록 입력 검증. 문제가 없으면 빈 배열을 반환해요. */
export function validateNewTour(draft: NewTourDraft, today: string): string[] {
  const errors: string[] = [];
  if (!draft.title.trim()) errors.push("제목을 입력해 주세요.");
  if (!draft.region.trim()) errors.push("지역을 입력해 주세요.");
  if (!Number.isInteger(draft.price) || draft.price <= 0) errors.push("가격을 입력해 주세요.");
  if (!Number.isInteger(draft.totalSeats) || draft.totalSeats < SEAT_MIN || draft.totalSeats > SEAT_MAX)
    errors.push(`좌석수는 ${SEAT_MIN}~${SEAT_MAX}석 사이로 입력해 주세요.`);
  const dates = draft.dates.filter(Boolean);
  if (dates.length === 0) errors.push("출발일을 1개 이상 입력해 주세요.");
  if (new Set(dates).size !== dates.length) errors.push("같은 출발일이 중복됐어요.");
  if (dates.some((d) => d < today)) errors.push("오늘 이전 날짜는 등록할 수 없어요.");
  if (draft.boardingPlaces.filter((p) => p.trim()).length === 0) errors.push("탑승지를 1곳 이상 입력해 주세요.");
  return errors;
}
