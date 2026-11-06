import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { computeFunnel, FUNNEL_STEPS, type FunnelStat } from "@/lib/funnel";
import { normalizeReservationNumber } from "@/lib/reservation-number";

const logSchema = z.object({
  sessionId: z.string().uuid(),
  tourId: z.string().uuid(),
  step: z.enum(["seat_select_start", "seat_select_complete", "reservation_submitted"]),
  reservationNumber: z.string().max(30).optional(),
});

/** 공개 기록 전용 — 조회 기능 없음. 같은 세션·투어·단계는 한 번만 저장합니다. */
export const logFunnelEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => logSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("funnel_events")
      .select("id")
      .eq("session_id", data.sessionId)
      .eq("tour_id", data.tourId)
      .eq("step", data.step)
      .limit(1);
    if (existing && existing.length > 0) return { ok: true };
    await supabaseAdmin.from("funnel_events").insert({
      session_id: data.sessionId,
      tour_id: data.tourId,
      step: data.step,
      reservation_number: data.reservationNumber ? normalizeReservationNumber(data.reservationNumber) : null,
    });
    return { ok: true };
  });

const statsSchema = z.object({
  code: z.string().trim().min(4).max(100),
  days: z.union([z.literal(7), z.literal(30), z.literal(0)]),
  tourId: z.string().uuid().nullable(),
});

export type FunnelReport = {
  stats: FunnelStat[];
  tours: { id: string; title: string; departDate: string }[];
};

export const getFunnelStats = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => statsSchema.parse(d))
  .handler(async ({ data }): Promise<FunnelReport> => {
    const expected = process.env["ADMIN_ACCESS_CODE"];
    if (!expected || data.code !== expected) throw new Error("관리자 접속 코드가 올바르지 않아요.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin.from("funnel_events").select("session_id, step, tour_id").in("step", [...FUNNEL_STEPS]).limit(50000);
    if (data.days > 0) q = q.gte("created_at", new Date(Date.now() - data.days * 86400000).toISOString());
    const { data: rows, error } = await q;
    if (error) throw new Error("통계를 불러오지 못했어요.");
    const all = rows ?? [];
    const filtered = data.tourId ? all.filter((r) => r.tour_id === data.tourId) : all;
    const ids = [...new Set(all.map((r) => r.tour_id))];
    const { data: tours } = ids.length
      ? await supabaseAdmin.from("tours").select("id, title, depart_date").in("id", ids).order("depart_date")
      : { data: [] };
    return {
      stats: computeFunnel(filtered),
      tours: (tours ?? []).map((t) => ({ id: t.id, title: t.title, departDate: t.depart_date })),
    };
  });
