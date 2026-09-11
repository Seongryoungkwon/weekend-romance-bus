import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  RESERVATION_COLUMNS,
  RESERVATION_ERRORS,
  TOUR_COLUMNS,
  friendlyReservationError as friendly,
  toDetail,
  type ReservationDetail,
  type ReservationRow,
  type TourRow,
} from "@/lib/reservation-detail";

export type { ReservationDetail } from "@/lib/reservation-detail";

const phoneSchema = z
  .string()
  .trim()
  .min(9, { message: "연락처를 정확히 입력해 주세요." })
  .max(20, { message: "연락처가 너무 깁니다." })
  .regex(/^[0-9-]+$/, { message: "연락처는 숫자와 - 만 입력할 수 있어요." });

const createSchema = z.object({
  tourId: z.string().uuid(),
  name: z
    .string()
    .trim()
    .min(1, { message: "예약자명을 입력해 주세요." })
    .max(30, { message: "예약자명은 30자 이내로 입력해 주세요." }),
  phone: phoneSchema,
  headcount: z.number().int().min(1).max(20),
  boardingPoint: z.string().trim().min(1).max(120),
  note: z.string().trim().max(300).optional().default(""),
});

const lookupSchema = z.object({
  reservationNumber: z.string().trim().min(4).max(30),
  phone: phoneSchema,
});

export const createReservation = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => createSchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error } = await supabaseAdmin.rpc("create_reservation", {
      p_tour_id: data.tourId,
      p_name: data.name,
      p_phone: data.phone,
      p_headcount: data.headcount,
      p_boarding_point: data.boardingPoint,
      p_note: data.note ?? "",
    });

    if (error) throw new Error(friendly(error.message));
    const row = created as unknown as ReservationRow;

    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", row.tour_id)
      .maybeSingle();

    return toDetail(row, (tour as TourRow | null) ?? null);
  });

export const lookupReservation = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => lookupSchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 30분이 지난 미결제 예약은 좌석을 반환하며 자동 취소됩니다.
    await supabaseAdmin.rpc("expire_unpaid_reservations");

    const { data: row, error } = await supabaseAdmin
      .from("reservations")
      .select(RESERVATION_COLUMNS)
      .eq("reservation_number", data.reservationNumber.toUpperCase())
      .eq("phone", data.phone)
      .maybeSingle();

    if (error) throw new Error(friendly(error.message));
    if (!row) throw new Error(RESERVATION_ERRORS["RESERVATION_NOT_FOUND"] as string);

    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", (row as ReservationRow).tour_id)
      .maybeSingle();

    return toDetail(row as ReservationRow, (tour as TourRow | null) ?? null);
  });

export const cancelReservation = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => lookupSchema.parse(data))
  .handler(async ({ data }): Promise<ReservationDetail> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const reservationNumber = data.reservationNumber.toUpperCase();

    const { data: existing } = await supabaseAdmin
      .from("reservations")
      .select("payment_status, payment_key, status")
      .eq("reservation_number", reservationNumber)
      .eq("phone", data.phone)
      .maybeSingle();

    if (!existing) throw new Error(RESERVATION_ERRORS["RESERVATION_NOT_FOUND"] as string);

    const paid = existing.payment_status === "paid" && Boolean(existing.payment_key);

    // 결제된 예약이면 먼저 환불하고, 환불이 성공한 뒤에 좌석을 반환합니다.
    if (paid && existing.status !== "cancelled") {
      const { cancelTossPayment } = await import("@/lib/toss.server");
      await cancelTossPayment(existing.payment_key as string, "고객 예약 취소");
    }

    const { data: cancelled, error } = await supabaseAdmin.rpc("cancel_reservation", {
      p_reservation_number: reservationNumber,
      p_phone: data.phone,
    });

    if (error) throw new Error(friendly(error.message));
    let row = cancelled as unknown as ReservationRow;

    if (paid) {
      const { data: refunded } = await supabaseAdmin.rpc("mark_reservation_refunded", {
        p_reservation_number: reservationNumber,
      });
      if (refunded) row = refunded as unknown as ReservationRow;
    }

    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", row.tour_id)
      .maybeSingle();

    return toDetail(row, (tour as TourRow | null) ?? null);
  });
