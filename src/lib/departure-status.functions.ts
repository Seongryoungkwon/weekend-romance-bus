import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { normalizeReservationNumber } from "@/lib/reservation-number";

export type DepartureStage = "confirmed" | "waiting" | "closed";

export type DepartureStatus = {
  reservationNumber: string;
  tourId: string;
  boardingPoint: string;
  tourTitle: string;
  departDate: string;
  meetingTime: string;
  stage: DepartureStage;
  reservedCount: number;
  minDepartureCount: number;
  remainingSeats: number;
};

export const DEPARTURE_STAGE_LABEL: Record<DepartureStage, string> = {
  confirmed: "출발확정",
  waiting: "출발대기",
  closed: "마감",
};

export const DEPARTURE_STAGE_MESSAGE: Record<DepartureStage, string> = {
  confirmed: "출발이 확정되었어요! 편하게 준비하세요.",
  waiting: "결제 인원과 배차를 확인하고 있어요. 출발 확정 안내를 기다려 주세요.",
  closed: "예약이 마감된 투어예요.",
};

const schema = z.object({
  reservationNumber: z.string().trim().min(4).max(40).transform(normalizeReservationNumber),
  // 최소한의 본인확인: 예약 시 입력한 연락처 뒷 4자리
  phoneLast4: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, { message: "연락처 뒷 4자리를 숫자로 입력해 주세요." }),
});

export const getDepartureStatus = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data }): Promise<DepartureStatus> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: row, error } = await supabaseAdmin
      .from("reservations")
      .select("reservation_number, phone, tour_id, boarding_point")
      .eq("reservation_number", data.reservationNumber)
      .maybeSingle();

    if (error) throw new Error(error.message);
    const digits = (row?.phone ?? "").replace(/[^0-9]/g, "");
    if (!row || digits.slice(-4) !== data.phoneLast4) {
      throw new Error("예약번호와 연락처 뒷 4자리가 일치하는 예약이 없어요.");
    }

    const { data: tour, error: tourError } = await supabaseAdmin
      .from("tours")
      .select(
        "title, depart_date, meeting_time, total_seats, remaining_seats, min_departure_count, status",
      )
      .eq("id", row.tour_id)
      .maybeSingle();
    if (tourError) throw new Error(tourError.message);
    if (!tour) throw new Error("투어 정보를 찾을 수 없어요.");

    // 관리자 "최소출발인원 미달" 판단과 동일한 기준을 사용합니다.
    const { operationalInventory } = await import("./pre-group.server");
    const seats = (await operationalInventory(supabaseAdmin, [row.tour_id])).get(row.tour_id);
    if (!seats) throw new Error("인원을 확인할 수 없어요.");
    const reservedCount = seats.paid;
    const confirmed = seats.managed ? seats.approved : reservedCount >= tour.min_departure_count;
    const stage: DepartureStage =
      tour.status === "cancelled"
        ? "closed"
        : confirmed
          ? "confirmed"
          : tour.status === "finished" || (!seats.managed && seats.available === 0)
            ? "closed"
            : "waiting";

    return {
      reservationNumber: row.reservation_number,
      tourId: row.tour_id,
      boardingPoint: row.boarding_point,
      tourTitle: tour.title,
      departDate: tour.depart_date,
      meetingTime: tour.meeting_time ?? "",
      stage,
      reservedCount,
      minDepartureCount: tour.min_departure_count,
      remainingSeats: seats.available,
    };
  });
