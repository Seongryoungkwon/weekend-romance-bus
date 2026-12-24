import type { Tour } from "@/lib/tours";

/**
 * 디자인 확인용 샘플 일정입니다. 데이터베이스에는 저장하지 않습니다.
 * 러버블 미리보기와 개발 서버의 브라우저에서만 목록에 섞이고, 실제 사이트와
 * 서버가 만든 HTML에는 나오지 않습니다. 예약도 접수되지 않습니다.
 */
const SAMPLE_ID_PREFIX = "00000000-0000-4000-8000-5a3b1e";

export function isPreviewHost(hostname: string) {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    /^id-preview(-[a-z0-9]+)?--[a-z0-9-]+\.lovable\.app$/.test(host) ||
    /^[a-z0-9-]+\.lovableproject(-dev)?\.com$/.test(host)
  );
}

/** 서버에서는 항상 false라서 샘플이 검색엔진이나 공유 링크에 실리지 않습니다. */
export function samplesEnabled() {
  return typeof window !== "undefined" && isPreviewHost(window.location.hostname);
}

export function isSampleTour(id: string) {
  return id.startsWith(SAMPLE_ID_PREFIX);
}

function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 오늘로부터 5일 이상 남은 첫 토요일 */
function firstSaturday(today: string) {
  const from = addDays(today, 5);
  return addDays(from, 6 - new Date(`${from}T00:00:00Z`).getUTCDay());
}

const COURSES = {
  gapyeong: { title: "가평 숲길 산책", theme: "근교나들이", region: "가평", price: 69000 },
  ganghwa: { title: "강화 바다 사진 여행", theme: "사진스팟", region: "강화", price: 59000 },
  paju: { title: "파주 미식 나들이", theme: "미식투어", region: "파주", price: 64000 },
  yangpyeong: { title: "양평 물소리길 힐링", theme: "힐링", region: "양평", price: 62000 },
} as const;

const TOTAL_SEATS = 28;

/** [코스, 첫 토요일부터 며칠 뒤, 잔여석] 28석, 최소 출발 20명 기준 */
const SCHEDULE: [keyof typeof COURSES, number, number][] = [
  ["ganghwa", 0, 3], // 마감임박
  ["paju", 1, 11], // 출발유력
  ["yangpyeong", 7, 7], // 출발확정
  ["gapyeong", 8, 19], // 모집 중
  ["ganghwa", 14, 6], // 출발확정
  ["yangpyeong", 15, 12], // 출발유력
  ["paju", 21, 20], // 모집 중
  ["gapyeong", 22, 4], // 마감임박
  ["ganghwa", 28, 22], // 모집 중
  ["paju", 29, 8], // 출발확정
];

export function sampleTours(today: string): Tour[] {
  const start = firstSaturday(today);
  return SCHEDULE.map(([key, offset, remaining], i) => {
    const course = COURSES[key];
    const cover = `/images/tour-${key}.jpg`;
    return {
      id: `${SAMPLE_ID_PREFIX}${String(i + 1).padStart(6, "0")}`,
      title: `[샘플] ${course.title}`,
      theme: course.theme,
      region: course.region,
      summary: "화면 확인용 샘플 일정입니다. 판매 상품이 아니며 예약되지 않습니다.",
      depart_date: addDays(start, offset),
      meeting_place: "서울역 1번 출구",
      meeting_time: "08:00",
      dismissal_place: "서울역",
      dismissal_time: "19:00",
      min_departure_count: 20,
      meeting_points: ["서울역 1번 출구"],
      course_description: "",
      itinerary: [
        { time: "08:00", title: "서울 출발" },
        { time: "10:00", title: `${course.region} 첫 번째 코스` },
        { time: "12:30", title: "점심 식사" },
        { time: "14:00", title: `${course.region} 두 번째 코스` },
        { time: "19:00", title: "서울 도착" },
      ],
      included: ["왕복 버스", "여행자보험"],
      excluded: ["중식", "개인 경비"],
      gallery: [cover, "/images/hero-bus.jpg"],
      cover_image: cover,
      price: course.price,
      paid_seats: TOTAL_SEATS - remaining,
      total_seats: TOTAL_SEATS,
      remaining_seats: remaining,
      status: "open",
      is_special: false,
      list_price: 0,
      special_limit_count: null,
      special_ends_at: null,
      is_social: false,
      seat_layout: "premium28_21",
      seat_surcharge_front: 3000,
      seat_surcharge_single: 5000,
      seat_discount_rear: 5000,
      child_price: null,
      walking_level: "easy",
      walking_distance: "약 2km",
      walking_note: "대부분 평지예요",
    };
  });
}

/** 잔여석 수와 맞도록 좌석표에 채워 보일 좌석 번호 */
export function sampleTakenSeats(tour: Pick<Tour, "total_seats" | "remaining_seats">) {
  const taken = tour.total_seats - tour.remaining_seats;
  // 5와 28은 서로소라서 번호가 겹치지 않고 고르게 흩어집니다.
  return Array.from({ length: taken }, (_, i) => ((i * 5 + 1) % tour.total_seats) + 1);
}
