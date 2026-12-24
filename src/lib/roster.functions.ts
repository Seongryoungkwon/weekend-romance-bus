import { legSchema, type Leg } from "./group-travel";
import { travelDb } from "./group-rpc";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import type { RosterRow, RosterStop } from "@/lib/roster";

export type RosterData = {
  tourId: string;
  title: string;
  departDate: string;
  rows: RosterRow[];
  stops: RosterStop[];
};

export type RosterTourOption = { id: string; title: string; departDate: string; status: string };

const GUIDE_ERROR = "명단 링크가 올바르지 않거나 만료됐어요. 담당자에게 새 링크를 요청해 주세요.";
/** 관리자 함수 입력 기본형 — 권한은 requireAdmin 미들웨어가 확인합니다. */
const adminInput = z.object({});
const tourSchema = adminInput.extend({ tourId: z.string().uuid() });
const tokenSchema = z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) });
const checkSchema = z.object({
  reservationId: z.string().uuid(),
  checked: z.boolean(),
  leg: legSchema.optional().default("outbound"),
});

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

async function loadRoster(tourId: string): Promise<RosterData | null> {
  const db = await admin();
  const { data: tour } = await db
    .from("tours")
    .select("id, title, depart_date")
    .eq("id", tourId)
    .maybeSingle();
  if (!tour) return null;
  const [{ data: rows, error }, { data: points }] = await Promise.all([
    db
      .from("reservations")
      .select(
        "id, reservation_number, customer_name, phone, traveler_name, traveler_phone, headcount, child_count, boarding_point, note, checked_in_at",
      )
      .eq("tour_id", tourId)
      .eq("payment_status", "paid")
      .neq("status", "cancelled"),
    db.from("tour_boarding_points").select("place, depart_time, sort_order").eq("tour_id", tourId),
  ]);
  if (error) throw new Error(error.message);
  const roll = await travelDb(db).rpc("travel_roll_rows", { p_tour: tourId });
  const { beforeGroupMigration } = await import("./pre-group.server");
  if (roll.error && !(await beforeGroupMigration(db, roll.error)))
    throw new Error("구간별 출석을 읽을 수 없어요.");
  const recorded = new Map((roll.data ?? []).map((r) => [r.id, r]));
  const valid = (rows ?? []).filter(
    (r) => roll.error || (recorded.has(r.id) && !recorded.get(r.id)?.refunding),
  );
  const ids = valid.map((r) => r.id);
  const { data: seatRows } = ids.length
    ? await db.from("reservation_seats").select("reservation_id, seat_no").in("reservation_id", ids)
    : { data: [] as { reservation_id: string; seat_no: number }[] };
  const seatsBy = new Map<string, number[]>();
  for (const s of seatRows ?? [])
    seatsBy.set(
      s.reservation_id,
      [...(seatsBy.get(s.reservation_id) ?? []), s.seat_no].sort((a, b) => a - b),
    );
  return {
    tourId: tour.id,
    title: tour.title,
    departDate: tour.depart_date,
    stops: (points ?? []).map((p) => ({
      place: p.place,
      departTime: p.depart_time,
      sortOrder: p.sort_order,
    })),
    rows: valid.map((r) => ({
      ...(roll.error ? {} : { legs: recorded.get(r.id)?.legs ?? [] }),
      id: r.id,
      reservationNumber: r.reservation_number,
      travelerName: r.traveler_name?.trim() || r.customer_name,
      travelerPhone: r.traveler_phone?.trim() || r.phone,
      customerName: r.customer_name,
      customerPhone: r.phone,
      headcount: r.headcount,
      childCount: Math.min(Math.max(r.child_count ?? 0, 0), r.headcount),
      boardingPoint: r.boarding_point,
      note: r.note ?? "",
      checkedIn: Boolean(r.checked_in_at),
      seats: seatsBy.get(r.id) ?? [],
    })),
  };
}

/** 링크 유효기간: 출발일 다음날(한국시간)까지 */
function tokenStillValid(departDate: string) {
  const kstToday = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  const end = new Date(`${departDate}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return kstToday <= end.toISOString().slice(0, 10);
}

async function tourIdForToken(token: string): Promise<string> {
  const db = await admin();
  const { data } = await db
    .from("tour_guide_links")
    .select("tour_id, tours(depart_date)")
    .eq("token", token)
    .maybeSingle();
  const depart = (data?.tours as { depart_date: string } | null)?.depart_date;
  if (!data || !depart || !tokenStillValid(depart)) throw new Error(GUIDE_ERROR);
  return data.tour_id;
}

async function setCheckIn(tourId: string, reservationId: string, checked: boolean, leg: Leg) {
  const db = await admin();
  const { error } = await travelDb(db).rpc("travel_roll", {
    p_tour: tourId,
    p_reservation: reservationId,
    p_leg: leg,
    p_checked: checked,
  });
  if (error && leg === "outbound") {
    const { beforeGroupMigration } = await import("./pre-group.server");
    if (await beforeGroupMigration(db, error)) {
      const { koreaToday } = await import("./reviews");
      const tour = await db
        .from("tours")
        .select("id")
        .eq("id", tourId)
        .eq("depart_date", koreaToday())
        .neq("status", "cancelled")
        .maybeSingle();
      if (tour.data && !tour.error) {
        const update = await db
          .from("reservations")
          .update({ checked_in_at: checked ? new Date().toISOString() : null })
          .eq("id", reservationId)
          .eq("tour_id", tourId)
          .eq("payment_status", "paid")
          .neq("status", "cancelled")
          .select("id");
        if (!update.error && update.data?.length) return { ok: true as const };
      }
    }
  }
  if (error)
    throw new Error(
      error.message === "CHECKIN_FIRST"
        ? "첫 탑승부터 확인해 주세요."
        : "운행 당일에만 유효한 예약의 탑승을 확인할 수 있어요.",
    );
  return { ok: true as const };
}

function makeToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/* ---------- 관리자 ---------- */

export const listRosterTours = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => adminInput.parse(d))
  .handler(async ({ data }): Promise<RosterTourOption[]> => {
    const db = await admin();
    const since = new Date(Date.now() + 9 * 3600_000 - 7 * 86400_000).toISOString().slice(0, 10);
    const { data: tours, error } = await db
      .from("tours")
      .select("id, title, depart_date, status")
      .gte("depart_date", since)
      .neq("status", "cancelled")
      .order("depart_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (tours ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      departDate: t.depart_date,
      status: t.status,
    }));
  });

export const getRosterForAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => tourSchema.parse(d))
  .handler(async ({ data }) => {
    const roster = await loadRoster(data.tourId);
    if (!roster) throw new Error("투어를 찾을 수 없어요.");
    const db = await admin();
    const { data: link } = await db
      .from("tour_guide_links")
      .select("token")
      .eq("tour_id", data.tourId)
      .maybeSingle();
    return { roster, guideToken: link?.token ?? null };
  });

export const issueGuideLink = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => tourSchema.parse(d))
  .handler(async ({ data }): Promise<{ token: string }> => {
    const db = await admin();
    const token = makeToken();
    const { error } = await db
      .from("tour_guide_links")
      .upsert({ tour_id: data.tourId, token, created_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return { token };
  });

export const setCheckInByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => tourSchema.merge(checkSchema).parse(d))
  .handler(async ({ data }) => {
    return setCheckIn(data.tourId, data.reservationId, data.checked, data.leg);
  });

/* ---------- 가이드·기사님 (링크 토큰) ---------- */

export const getRosterByToken = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const r = tokenSchema.safeParse(d);
    if (!r.success) throw new Error(GUIDE_ERROR);
    return r.data;
  })
  .handler(async ({ data }): Promise<RosterData> => {
    const tourId = await tourIdForToken(data.token);
    const roster = await loadRoster(tourId);
    if (!roster) throw new Error(GUIDE_ERROR);
    return roster;
  });

export const setCheckInByToken = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => tokenSchema.merge(checkSchema).parse(d))
  .handler(async ({ data }) => {
    const tourId = await tourIdForToken(data.token);
    return setCheckIn(tourId, data.reservationId, data.checked, data.leg);
  });
