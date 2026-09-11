import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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

export type ReservationDetail = {
  reservationNumber: string;
  customerName: string;
  phone: string;
  headcount: number;
  boardingPoint: string;
  note: string;
  totalPrice: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  tour: {
    id: string;
    title: string;
    theme: string;
    region: string;
    departDate: string;
    meetingPlace: string;
    coverImage: string;
    price: number;
  } | null;
};

const ERROR_MESSAGES: Record<string, string> = {
  NOT_ENOUGH_SEATS: "잔여 좌석이 부족해요. 인원을 줄이거나 다른 투어를 확인해 주세요.",
  TOUR_NOT_OPEN: "이 투어는 예약이 마감되었어요.",
  TOUR_NOT_FOUND: "투어 정보를 찾을 수 없어요.",
  RESERVATION_NOT_FOUND: "예약번호와 연락처가 일치하는 예약이 없어요.",
  INVALID_HEADCOUNT: "인원 수를 다시 확인해 주세요.",
};

function friendly(message: string) {
  for (const key of Object.keys(ERROR_MESSAGES)) {
    if (message.includes(key)) return ERROR_MESSAGES[key] as string;
  }
  return "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

type ReservationRow = {
  reservation_number: string;
  customer_name: string;
  phone: string;
  headcount: number;
  boarding_point: string;
  note: string;
  total_price: number;
  status: string;
  payment_status: string;
  created_at: string;
  tour_id: string;
};

type TourRow = {
  id: string;
  title: string;
  theme: string;
  region: string;
  depart_date: string;
  meeting_place: string;
  cover_image: string;
  price: number;
};

function toDetail(row: ReservationRow, tour: TourRow | null): ReservationDetail {
  return {
    reservationNumber: row.reservation_number,
    customerName: row.customer_name,
    phone: row.phone,
    headcount: row.headcount,
    boardingPoint: row.boarding_point,
    note: row.note,
    totalPrice: row.total_price,
    status: row.status,
    paymentStatus: row.payment_status,
    createdAt: row.created_at,
    tour: tour
      ? {
          id: tour.id,
          title: tour.title,
          theme: tour.theme,
          region: tour.region,
          departDate: tour.depart_date,
          meetingPlace: tour.meeting_place,
          coverImage: tour.cover_image,
          price: tour.price,
        }
      : null,
  };
}

const TOUR_COLUMNS = "id, title, theme, region, depart_date, meeting_place, cover_image, price";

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

    const { data: row, error } = await supabaseAdmin
      .from("reservations")
      .select(
        "reservation_number, customer_name, phone, headcount, boarding_point, note, total_price, status, payment_status, created_at, tour_id",
      )
      .eq("reservation_number", data.reservationNumber.toUpperCase())
      .eq("phone", data.phone)
      .maybeSingle();

    if (error) throw new Error(friendly(error.message));
    if (!row) throw new Error(ERROR_MESSAGES["RESERVATION_NOT_FOUND"] as string);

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

    const { data: cancelled, error } = await supabaseAdmin.rpc("cancel_reservation", {
      p_reservation_number: data.reservationNumber.toUpperCase(),
      p_phone: data.phone,
    });

    if (error) throw new Error(friendly(error.message));
    const row = cancelled as unknown as ReservationRow;

    const { data: tour } = await supabaseAdmin
      .from("tours")
      .select(TOUR_COLUMNS)
      .eq("id", row.tour_id)
      .maybeSingle();

    return toDetail(row, (tour as TourRow | null) ?? null);
  });
