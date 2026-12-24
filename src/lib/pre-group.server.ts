import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { inventory, InventoryNotReady } from "./group-rpc";

type Client = SupabaseClient<Database>;

// During Git sync, the code may arrive before the tracked Drizzle migrations.
// Require both a missing RPC and an absent group table. Permission errors, timeouts,
// partial installations and business logic failures must never enable old writes.
export async function beforeGroupMigration(db: Client, error: { code: string }) {
  if (error.code !== "PGRST202") return false;
  const schema = db as unknown as SupabaseClient<{
    public: {
      Tables: {
        travel_campaigns: {
          Row: { id: string };
          Insert: never;
          Update: never;
          Relationships: [];
        };
      };
      Views: Record<never, never>;
      Functions: Record<never, never>;
    };
  }>;
  const check = await schema.from("travel_campaigns").select("id").limit(0);
  return check.error?.code === "PGRST205";
}

// Called only by authenticated admin operations and the verified reservation lookup.
// Use actual paid headcounts. Never infer payments from occupied or held seats.
export async function operationalInventory(db: Client, ids: string[]) {
  try {
    return await inventory(db, ids);
  } catch (e) {
    if (!(e instanceof InventoryNotReady) || !(await beforeGroupMigration(db, e))) throw e;
  }

  const { data, error } = await db
    .from("tours")
    .select("id, remaining_seats, reservations(headcount)")
    .in("id", ids)
    .eq("reservations.payment_status", "paid")
    .neq("reservations.status", "cancelled");
  if (error || !data || data.length !== new Set(ids).size)
    throw new Error("기존 회차의 결제 인원을 확인하지 못했어요.");
  return new Map(
    data.map((tour) => [
      tour.id,
      {
        tour_id: tour.id,
        available: tour.remaining_seats,
        paid: tour.reservations.reduce((sum, r) => sum + r.headcount, 0),
        managed: false,
        approved: false,
      },
    ]),
  );
}
