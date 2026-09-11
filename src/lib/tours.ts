import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type ItineraryStop = { time: string; title: string };

export type Tour = {
  id: string;
  title: string;
  theme: string;
  region: string;
  summary: string;
  depart_date: string;
  meeting_place: string;
  meeting_points: string[];
  course_description: string;
  itinerary: ItineraryStop[];
  included: string[];
  excluded: string[];
  gallery: string[];
  cover_image: string;
  price: number;
  total_seats: number;
  remaining_seats: number;
  status: string;
};

const COLUMNS = "*";

function normalize(row: Record<string, unknown>): Tour {
  const itinerary = Array.isArray(row["itinerary"]) ? (row["itinerary"] as ItineraryStop[]) : [];
  return { ...(row as unknown as Tour), itinerary };
}

export const toursQuery = queryOptions({
  queryKey: ["tours"],
  queryFn: async (): Promise<Tour[]> => {
    const { data, error } = await supabase
      .from("tours")
      .select(COLUMNS)
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => normalize(row as Record<string, unknown>));
  },
});

export const tourQuery = (id: string) =>
  queryOptions({
    queryKey: ["tour", id],
    queryFn: async (): Promise<Tour | null> => {
      const { data, error } = await supabase.from("tours").select(COLUMNS).eq("id", id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? normalize(data as Record<string, unknown>) : null;
    },
  });

export const THEMES = ["근교나들이", "사진스팟", "미식투어", "힐링"] as const;

export const PRICE_RANGES = [
  { key: "all", label: "전체" },
  { key: "under50", label: "5만원 이하", min: 0, max: 49999 },
  { key: "50to60", label: "5~6만원대", min: 50000, max: 69999 },
  { key: "over70", label: "7만원 이상", min: 70000, max: Number.MAX_SAFE_INTEGER },
] as const;
