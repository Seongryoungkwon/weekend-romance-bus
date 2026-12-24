import { getTourStage, TOUR_STAGE_COLOR } from "@/lib/tour-stage";
import type { Tour } from "@/lib/tours";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 모집 상태 색으로 칠한 날짜 블록 */
export function DateBlock({ tour }: { tour: Tour }) {
  const [y = 1970, m = 1, d = 1] = tour.depart_date.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return (
    <span
      className={`flex w-16 shrink-0 flex-col items-center rounded-xl py-2 leading-none tabular-nums ${TOUR_STAGE_COLOR[getTourStage(tour)].solid}`}
    >
      <span className="text-xs font-bold">{m}월</span>
      <span className="mt-1 text-2xl font-extrabold">{d}</span>
      <span className="mt-1 text-xs font-bold">{weekday}요일</span>
    </span>
  );
}
