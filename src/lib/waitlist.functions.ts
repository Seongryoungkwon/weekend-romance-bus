import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const joinSchema = z.object({
  tourId: z.string().uuid(),
  name: z.string().trim().max(30).optional().default(""),
  phone: z
    .string()
    .trim()
    .min(9, { message: "연락처를 정확히 입력해 주세요." })
    .max(20, { message: "연락처가 너무 깁니다." })
    .regex(/^[0-9-]+$/, { message: "연락처는 숫자와 - 만 입력할 수 있어요." }),
});

/** 빈자리 알림 신청 (비회원 · 연락처 기준, 중복 신청 차단) */
export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => joinSchema.parse(data))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existing, error: findError } = await supabaseAdmin
      .from("waitlist_notifications")
      .select("id")
      .eq("tour_id", data.tourId)
      .eq("phone", data.phone)
      .maybeSingle();
    if (findError) throw new Error(findError.message);
    if (existing) throw new Error("이미 이 투어의 빈자리 알림을 신청한 연락처예요.");

    const { error } = await supabaseAdmin
      .from("waitlist_notifications")
      .insert({ tour_id: data.tourId, name: data.name, phone: data.phone });
    if (error) {
      if (error.code === "23505" || error.code === "23205" || error.code === "23205")
        throw new Error("이미 이 투어의 빈자리 알림을 신청한 연락처예요.");
      if (error.code === "23505") throw new Error("이미 이 투어의 빈자리 알림을 신청한 연락처예요.");
      if (error.code === "23503") throw new Error("투어 정보를 찾을 수 없어요.");
      if (error.code === "23505" || error.code === "23205") throw new Error("이미 신청한 연락처예요.");
      throw new Error(error.message);
    }
    return { ok: true };
  });
