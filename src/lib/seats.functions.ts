import { createServerFn } from "@tanstack/react-start";
import { isHoldExpired, type SeatHold } from "@/lib/seat-hold";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";

const SEAT_ERRORS: Record<string, string> = {
  LAYOUT_LOCKED: "이미 예약이 있는 회차는 버스 형태를 바꿀 수 없어요.",
  INVALID_LAYOUT: "버스 형태를 다시 선택해 주세요.",
  REAR_TOO_LARGE: "맨 뒷줄 할인금은 투어 요금보다 작아야 해요.",
  INVALID_CHILD_PRICE: "어린이 요금은 성인 요금 이하로 입력해 주세요.",
  INVALID_SURCHARGE: "추가요금은 0원~100,000원 사이로 입력해 주세요.",
  SEAT_TAKEN: "이미 다른 분이 앉은 좌석이에요.",
  INVALID_SEAT: "선택할 수 없는 좌석이에요.",
  SEAT_NOT_FOUND: "옮길 좌석을 찾지 못했어요.",
  RESERVATION_NOT_FOUND: "예약을 찾을 수 없어요.",
  TOUR_NOT_FOUND: "투어를 찾을 수 없어요.",
};
function friendly(message: string) {
  for (const k of Object.keys(SEAT_ERRORS)) if (message.includes(k)) return SEAT_ERRORS[k] as string;
  return "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

/** 공개: 이미 팔린(또는 결제 대기 중인) 좌석 번호만 돌려줍니다. 개인정보 없음. */
export const getTakenSeats = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ tourId: z.string().uuid() }).parse(d))
  .handler(async ({ data }): Promise<number[]> => {
    const db = await admin();
    // 공개 조회는 읽기만 합니다. 만료된 결제 대기 좌석은 여기서 걸러 내고,
    // 실제 정리는 예약 생성 DB 함수가 시작할 때 수행합니다.
    const { data: rows, error } = await db
      .from("reservation_seats")
      .select("seat_no, reservations!inner ( status, payment_status, hold_expires_at )")
      .eq("tour_id", data.tourId);
    if (error) throw new Error("좌석 정보를 불러오지 못했어요.");
    const now = Date.now();
    return ((rows ?? []) as unknown as { seat_no: number; reservations: SeatHold | SeatHold[] | null }[])
      .filter((r) => {
        const hold = Array.isArray(r.reservations) ? r.reservations[0] : r.reservations;
        return !hold || !isHoldExpired(hold, now);
      })
      .map((r) => r.seat_no)
      .sort((a, b) => a - b);
  });

const adminTour = z.object({ tourId: z.string().uuid() });

export type AdminSeatInfo = {
  layout: string;
  front: number;
  single: number;
  rear: number;
  childPrice: number | null;
  price: number;
  seats: { seat: number; reservationId: string; reservationNumber: string; name: string; paid: boolean }[];
};

export const getSeatsForAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => adminTour.parse(d))
  .handler(async ({ data }): Promise<AdminSeatInfo> => {
    const db = await admin();
    const { data: tour } = await db
      .from("tours")
      .select("seat_layout, seat_surcharge_front, seat_surcharge_single, seat_discount_rear, child_price, price")
      .eq("id", data.tourId)
      .maybeSingle();
    if (!tour) throw new Error(SEAT_ERRORS["TOUR_NOT_FOUND"]);
    const { data: rows } = await db
      .from("reservation_seats")
      .select("seat_no, reservation_id, reservations(reservation_number, customer_name, traveler_name, payment_status)")
      .eq("tour_id", data.tourId);
    return {
      layout: tour.seat_layout,
      front: tour.seat_surcharge_front,
      single: tour.seat_surcharge_single,
      rear: tour.seat_discount_rear,
      childPrice: tour.child_price,
      price: tour.price,
      seats: (rows ?? []).map((r) => {
        const res = r.reservations as { reservation_number: string; customer_name: string; traveler_name: string | null; payment_status: string } | null;
        return {
          seat: r.seat_no,
          reservationId: r.reservation_id,
          reservationNumber: res?.reservation_number ?? "",
          name: res?.traveler_name?.trim() || res?.customer_name || "",
          paid: res?.payment_status === "paid",
        };
      }),
    };
  });

export const setSeatLayoutByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    adminTour
      .extend({
        layout: z.enum(["free", "premium28", "premium28_21"]),
        front: z.number().int().min(0).max(100000),
        single: z.number().int().min(0).max(100000),
        rear: z.number().int().min(0).max(100000).optional().default(0),
        childPrice: z.number().int().min(1).max(10_000_000).nullable().optional().default(null),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await admin();
    const { error } = await db.rpc("admin_set_seat_layout", {
      p_tour_id: data.tourId,
      p_layout: data.layout,
      p_front: data.front,
      p_single: data.single,
      p_rear: data.rear ?? 0,
    });
    if (error) throw new Error(friendly(error.message));
    const { error: childError } = await db.rpc("admin_set_child_price", {
      p_tour_id: data.tourId,
      p_child_price: data.childPrice ?? null,
    } as never);
    if (childError) throw new Error(friendly(childError.message));
    return { ok: true as const };
  });

export const moveSeatByAdmin = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    adminTour
      .extend({ reservationId: z.string().uuid(), from: z.number().int().min(1).max(28), to: z.number().int().min(1).max(28) })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await admin();
    const { error } = await db.rpc("admin_move_seat", {
      p_reservation_id: data.reservationId,
      p_from: data.from,
      p_to: data.to,
    });
    if (error) throw new Error(friendly(error.message));
    return { ok: true as const };
  });
