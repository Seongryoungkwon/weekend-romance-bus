import { createHash } from "crypto";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({
  tourId: z.string().uuid(),
});

export type RecentConfirmedReservation = {
  token: string;
  maskedName: string;
  occurredAt: string;
};

function maskName(name: string) {
  const characters = Array.from(name.trim());
  if (characters.length === 0) return "고객";
  return `${characters[0]}${"*".repeat(Math.max(1, characters.length - 1))}`;
}

export const getRecentConfirmedReservations = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<RecentConfirmedReservation[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: reservations, error } = await supabaseAdmin
      .from("reservations")
      .select("id, customer_name, created_at, approved_at")
      .eq("tour_id", data.tourId)
      .eq("status", "confirmed")
      .eq("payment_status", "paid")
      .is("cancelled_at", null)
      .gte("created_at", sevenDaysAgo)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) {
      console.error("[social-proof] Failed to load recent reservations", error.message);
      return [];
    }

    return (reservations ?? []).map((reservation) => ({
      token: createHash("sha256").update(reservation.id).digest("hex").slice(0, 24),
      maskedName: maskName(reservation.customer_name),
      occurredAt: reservation.approved_at ?? reservation.created_at,
    }));
  });