import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type BoardingPoint = {
  id: string;
  sort_order: number;
  place: string;
  address: string;
  depart_time: string;
  photo_url: string;
  find_tip: string;
};

/** 출발 전 이용안내 문자 정책 문구 */
export const PRE_DEPARTURE_NOTICE =
  "출발 1일 전 저녁 7시경 이용안내 문자를 보내드려요. 밤 8시까지 문자를 못 받으셨다면 고객센터로 확인 부탁드려요.";

export const boardingPointsQuery = (tourId: string) =>
  queryOptions({
    queryKey: ["boarding-points", tourId],
    queryFn: async (): Promise<BoardingPoint[]> => {
      const { data, error } = await supabase
        .from("tour_boarding_points")
        .select("id, sort_order, place, address, depart_time, photo_url, find_tip")
        .eq("tour_id", tourId)
        .order("sort_order", { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []) as BoardingPoint[];
    },
  });

export type TourBoardingPoint = BoardingPoint & { tour_id: string };

export const allBoardingPointsQuery = queryOptions({
  queryKey: ["boarding-points", "all"],
  queryFn: async (): Promise<TourBoardingPoint[]> => {
    const { data, error } = await supabase
      .from("tour_boarding_points")
      .select("id, tour_id, sort_order, place, address, depart_time, photo_url, find_tip")
      .order("place", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as TourBoardingPoint[];
  },
});

/** 네이버지도 검색 딥링크 (앱이 없으면 웹 지도로 열립니다) */
export function naverMapUrl(point: Pick<BoardingPoint, "place" | "address">) {
  const q = encodeURIComponent(point.address || point.place);
  return `https://map.naver.com/p/search/${q}`;
}

/** 카카오맵 검색 딥링크 */
export function kakaoMapUrl(point: Pick<BoardingPoint, "place" | "address">) {
  const q = encodeURIComponent(point.address || point.place);
  return `https://map.kakao.com/?q=${q}`;
}

/** 예약 시 저장할 탑승 위치 라벨 */
export function boardingLabel(point: Pick<BoardingPoint, "place" | "depart_time">) {
  return point.depart_time ? `${point.place} (${point.depart_time} 출발)` : point.place;
}
