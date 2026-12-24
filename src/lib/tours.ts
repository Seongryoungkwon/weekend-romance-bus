import { inventory, InventoryNotReady } from "./group-rpc";
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { coverOrDefault } from "@/lib/tour-content";
import { isSampleTour, samplesEnabled, sampleTours } from "@/lib/sample-tours";

export type ItineraryStop = { time: string; title: string };

export type TourStop = {
  id: string;
  sort_order: number;
  place: string;
  start_time: string;
  end_time: string;
  description: string;
  tags: string[];
};

export type TourStatus = "confirmed" | "recruiting" | "almostFull" | "closed";

export type Tour = {
  id: string;
  title: string;
  theme: string;
  region: string;
  summary: string;
  depart_date: string;
  meeting_place: string;
  meeting_time: string;
  dismissal_place: string;
  dismissal_time: string;
  min_departure_count: number;
  meeting_points: string[];
  course_description: string;
  itinerary: ItineraryStop[];
  included: string[];
  excluded: string[];
  gallery: string[];
  cover_image: string;
  price: number;
  paid_seats?: number;
  group_managed?: boolean;
  departure_approved?: boolean;
  total_seats: number;
  remaining_seats: number;
  status: string;
  is_special: boolean;
  list_price: number;
  special_limit_count: number | null;
  special_ends_at: string | null;
  is_social: boolean;
  seat_layout: string;
  seat_surcharge_front: number;
  seat_surcharge_single: number;
  seat_discount_rear: number;
  child_price: number | null;
  walking_level: string;
  walking_distance: string;
  walking_note: string;
};

const COLUMNS = "*";

function normalize(row: Record<string, unknown>): Tour {
  const itinerary = Array.isArray(row["itinerary"]) ? (row["itinerary"] as ItineraryStop[]) : [];
  const tour = row as unknown as Tour;
  // 대표사진이 비어 있는 투어는 깨진 이미지 대신 기본 이미지를 보여줍니다.
  return {
    ...tour,
    itinerary,
    cover_image: coverOrDefault(tour.cover_image),
    gallery: (tour.gallery ?? []).filter(Boolean),
  };
}

async function withInventory(tours: Tour[]): Promise<Tour[]> {
  const stats = await inventory(
    supabase,
    tours.map((t) => t.id),
  ).catch((error: unknown) => {
    if (error instanceof InventoryNotReady) return null;
    throw error;
  });
  if (!stats) return tours;
  return tours.map((t) => {
    const row = stats.get(t.id);
    if (!row) throw new Error("투어 인원을 다시 확인해 주세요.");
    return {
      ...t,
      remaining_seats: row.available,
      paid_seats: row.paid,
      group_managed: row.managed,
      departure_approved: row.approved,
      status:
        t.status === "closed" && t.remaining_seats === 0 && row.available > 0 ? "open" : t.status,
    };
  });
}
export function departureConfirmed(tour: Tour) {
  return (
    tour.status !== "cancelled" &&
    tour.paid_seats != null &&
    (tour.group_managed
      ? !!tour.departure_approved
      : reservedCount(tour) >= tour.min_departure_count)
  );
}

function seoulToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
}

/** 미리보기 브라우저에서만 샘플 일정을 섞습니다. 실제 사이트에서는 그대로 돌려줍니다. */
function withSamples(tours: Tour[], match: (tour: Tour) => boolean = () => true) {
  if (!samplesEnabled()) return tours;
  return [...tours, ...sampleTours(seoulToday()).filter(match)].sort((a, b) =>
    a.depart_date.localeCompare(b.depart_date),
  );
}

export const toursQuery = queryOptions({
  queryKey: ["tours"],
  queryFn: async (): Promise<Tour[]> => {
    const { data, error } = await supabase
      .from("tours")
      .select(COLUMNS)
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return withSamples(
      await withInventory((data ?? []).map((row) => normalize(row as Record<string, unknown>))),
    );
  },
});

export const tourQuery = (id: string) =>
  queryOptions({
    queryKey: ["tour", id],
    queryFn: async (): Promise<Tour | null> => {
      if (isSampleTour(id)) return withSamples([], (tour) => tour.id === id)[0] ?? null;
      const { data, error } = await supabase
        .from("tours")
        .select(COLUMNS)
        .eq("id", id)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data
        ? ((await withInventory([normalize(data as Record<string, unknown>)]))[0] ?? null)
        : null;
    },
  });

export const tourRoundsQuery = (title: string) =>
  queryOptions({
    queryKey: ["tour-rounds", title],
    queryFn: async (): Promise<Tour[]> => {
      const today = seoulToday();
      const { data, error } = await supabase
        .from("tours")
        .select(COLUMNS)
        .eq("title", title)
        // 예약은 출발 전날까지만 받으므로 내일 이후 회차만 예정 회차로 안내합니다.
        .gt("depart_date", today)
        .order("depart_date", { ascending: true });
      if (error) throw new Error(error.message);
      return withSamples(
        await withInventory((data ?? []).map((row) => normalize(row as Record<string, unknown>))),
        (tour) => tour.title === title,
      );
    },
  });

export const tourStopsQuery = (tourId: string) =>
  queryOptions({
    queryKey: ["tour-stops", tourId],
    queryFn: async (): Promise<TourStop[]> => {
      const { data, error } = await supabase
        .from("tour_stops")
        .select("id, sort_order, place, start_time, end_time, description, tags")
        .eq("tour_id", tourId)
        .order("sort_order", { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as TourStop[];
    },
  });

/** 취소·환불 대기와 미결제를 뺀 결제 인원 */
export function reservedCount(tour: Pick<Tour, "paid_seats">) {
  return tour.paid_seats ?? 0;
}

/** "11:00~11:50 (50분)" 형태의 라벨 */
export function stopTimeLabel(start: string, end: string) {
  if (!start) return "";
  if (!end) return start;
  const minutes = toMinutes(end) - toMinutes(start);
  return minutes > 0 ? `${start}~${end} (${minutes}분)` : `${start}~${end}`;
}

function toMinutes(value: string) {
  const [h = 0, m = 0] = value.split(":").map(Number);
  return h * 60 + m;
}

export const THEMES = ["근교나들이", "사진스팟", "미식투어", "힐링"] as const;

export const PRICE_RANGES = [
  { key: "all", label: "전체" },
  { key: "under50", label: "5만원 이하", min: 0, max: 49999 },
  { key: "50to60", label: "5~6만원대", min: 50000, max: 69999 },
  { key: "over70", label: "7만원 이상", min: 70000, max: Number.MAX_SAFE_INTEGER },
] as const;

export function getTourStatus(tour: Tour): TourStatus {
  if (tour.status !== "open" || tour.remaining_seats === 0) return "closed";
  if (tour.remaining_seats > 0 && tour.remaining_seats <= 5) return "almostFull";
  if (departureConfirmed(tour)) return "confirmed";
  return "recruiting";
}
