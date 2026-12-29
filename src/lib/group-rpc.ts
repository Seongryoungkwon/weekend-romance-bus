import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import type { Invitation, Leg, Ops, Workspace } from "./group-travel";
import type { ReservationRow } from "./reservation-detail";

// Keep the local RPC contract beside the migrations until Lovable regenerates types.
type Rpc<T, R> = { Args: T; Returns: R };
type Inventory = {
  tour_id: string;
  available: number;
  paid: number;
  managed: boolean;
  approved: boolean;
};
type Functions = {
  club_explore: Rpc<{ p_actor: string; p_op: Json }, Json>;
  travel_inventory: Rpc<{ p_tours: string[] }, Inventory[]>;
  travel_room: Rpc<
    { p_user: string; p_group: string | null; p_campaign: string | null },
    Workspace
  >;
  travel_console: Rpc<{ p_campaign: string | null }, Ops>;
  travel_member_action: Rpc<{ p_user: string; p_data: Json }, string>;
  travel_membership_action: Rpc<{ p_user: string; p_data: Json }, string>;
  travel_invite_preview: Rpc<{ p_invite: string; p_campaign: string | null }, Invitation | null>;
  travel_admin_action: Rpc<{ p_admin: string; p_data: Json }, string>;
  create_travel_booking: Rpc<
    { p_user: string; p_group: string; p_tour: string; p_input: Json },
    ReservationRow
  >;
  travel_begin_refund: Rpc<
    { p_id: string; p_amount: number; p_rate: number; p_reason: string },
    boolean
  >;
  travel_roll: Rpc<
    { p_tour: string; p_reservation: string; p_leg: Leg; p_checked: boolean },
    boolean
  >;
  travel_roll_rows: Rpc<{ p_tour: string }, { id: string; refunding: boolean; legs: Leg[] }[]>;
};
export function travelDb(db: SupabaseClient<Database>) {
  return db as unknown as SupabaseClient<{
    public: { Tables: Record<never, never>; Views: Record<never, never>; Functions: Functions };
  }>;
}
// Git sync may refresh the preview before PostgREST has loaded the new migration.
// Only the public catalog may fall back to the existing tour row in that window.
export class InventoryNotReady extends Error {
  readonly code = "PGRST202";
}
export async function inventory(db: SupabaseClient<Database>, ids: string[]) {
  if (!ids.length) return new Map<string, Inventory>();
  const { data, error } = await travelDb(db).rpc("travel_inventory", { p_tours: ids });
  if (error?.code === "PGRST202") throw new InventoryNotReady("모임 좌석 집계를 준비 중이에요.");
  if (error) throw new Error("잔여 좌석을 확인하지 못했어요. 잠시 후 다시 확인해 주세요.");
  return new Map((data ?? []).map((row) => [row.tour_id, row]));
}
