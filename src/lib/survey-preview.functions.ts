import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { koreaToday } from "./reviews";

// A BAND/café survey link is public. Never look up a member invitation or
// return the private campaign row, the operator's costs or the responses.
export const getSurveyPreview = createServerFn({ method: "GET" })
  .validator((id: unknown) => z.string().uuid().parse(id))
  .handler(async ({ data: id }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("travel_campaigns")
      .select("title,first_day,second_day,price")
      .eq("id", id)
      .is("tour_id", null)
      .is("approved_at", null)
      .gt("first_day", koreaToday())
      .maybeSingle();
    if (error) throw new Error("조사 일정을 확인하지 못했어요.");
    if (!data) return null;
    return { title: data.title, first: data.first_day, second: data.second_day, price: data.price };
  });
