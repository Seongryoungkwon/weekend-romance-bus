import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { assertAdminCode } from "@/lib/admin-code.server";
import {
  TOUR_IMAGE_BUCKET,
  isAllowedImageUrl,
  isPhotoMissing,
  tourContentSchema,
  type TourContent,
} from "@/lib/tour-content";

const codeSchema = z.object({ code: z.string().trim().min(4).max(100) });

export type AdminTourContentGroup = {
  title: string;
  /** 저장하면 적용되는 예정 회차(종료·취소 제외) 수 */
  upcomingCount: number;
  nextDepartDate: string;
  firstTourId: string;
  missingPhoto: boolean;
  content: TourContent;
};

const SAVE_ERRORS: Record<string, string> = {
  GALLERY_REQUIRED: "사진을 1장 이상 등록해 주세요.",
  THEME_REGION_REQUIRED: "테마와 지역을 입력해 주세요.",
  STOP_PLACE_REQUIRED: "코스 장소 이름을 입력해 주세요.",
  INVALID_STOPS: "코스 정보를 다시 확인해 주세요.",
  NO_TARGET_TOURS: "적용할 예정 회차가 없어요. 종료·취소된 회차는 바꾸지 않아요.",
};

/** 제목별로 묶은 투어 콘텐츠 목록 (종료·취소 회차 제외) */
export const listTourContentGroups = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => codeSchema.parse(data))
  .handler(async ({ data }): Promise<AdminTourContentGroup[]> => {
    assertAdminCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tours, error } = await supabaseAdmin
      .from("tours")
      .select("id, title, depart_date, cover_image, gallery, summary, theme, region, included, excluded, dismissal_place, dismissal_time")
      .in("status", ["open", "closed"])
      .order("depart_date", { ascending: true });
    if (error) throw new Error("투어 목록을 불러오지 못했어요.");

    const groups = new Map<string, AdminTourContentGroup>();
    for (const t of tours ?? []) {
      const existing = groups.get(t.title);
      if (existing) {
        existing.upcomingCount += 1;
        existing.missingPhoto = existing.missingPhoto || isPhotoMissing(t.cover_image);
        continue;
      }
      const gallery = (t.gallery ?? []).filter(Boolean);
      groups.set(t.title, {
        title: t.title,
        upcomingCount: 1,
        nextDepartDate: t.depart_date,
        firstTourId: t.id,
        missingPhoto: isPhotoMissing(t.cover_image),
        content: {
          gallery: gallery.length > 0 ? gallery : t.cover_image ? [t.cover_image] : [],
          summary: t.summary ?? "",
          theme: t.theme,
          region: t.region,
          stops: [],
          included: t.included ?? [],
          excluded: t.excluded ?? [],
          dismissalPlace: t.dismissal_place ?? "",
          dismissalTime: t.dismissal_time ?? "",
        },
      });
    }

    const list = [...groups.values()];
    const ids = list.map((g) => g.firstTourId);
    if (ids.length > 0) {
      const { data: stops, error: stopError } = await supabaseAdmin
        .from("tour_stops")
        .select("tour_id, sort_order, place, start_time, end_time, description, tags")
        .in("tour_id", ids)
        .order("sort_order", { ascending: true });
      if (stopError) throw new Error("코스 정보를 불러오지 못했어요.");
      const byTour = new Map(list.map((g) => [g.firstTourId, g]));
      for (const s of stops ?? []) {
        byTour.get(s.tour_id)?.content.stops.push({
          place: s.place,
          startTime: s.start_time ?? "",
          endTime: s.end_time ?? "",
          description: s.description ?? "",
          tags: s.tags ?? [],
        });
      }
    }
    return list;
  });

/** 관리자 전용: 사진 저장소에 올릴 수 있는 1회용 서명 업로드 URL을 발급합니다. */
export const createTourImageUploadUrl = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    codeSchema
      .extend({
        contentType: z.enum(["image/webp", "image/jpeg"]),
        kind: z.enum(["tour", "boarding"]),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ path: string; token: string; publicUrl: string }> => {
    assertAdminCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const folder = data.kind === "tour" ? "tours" : "boarding";
    const ext = data.contentType === "image/webp" ? "webp" : "jpg";
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const bucket = supabaseAdmin.storage.from(TOUR_IMAGE_BUCKET);
    const { data: signed, error } = await bucket.createSignedUploadUrl(path);
    if (error || !signed) throw new Error("사진 업로드를 준비하지 못했어요.");
    return { path, token: signed.token, publicUrl: bucket.getPublicUrl(path).data.publicUrl };
  });

/** 같은 제목의 예정 회차 전체에 콘텐츠를 한 번에 저장합니다 (종료·취소 회차 제외). */
export const saveTourContent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => codeSchema.merge(tourContentSchema).parse(data))
  .handler(async ({ data }): Promise<{ appliedCount: number }> => {
    assertAdminCode(data.code);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const base = supabaseAdmin.storage.from(TOUR_IMAGE_BUCKET).getPublicUrl("x").data.publicUrl.replace(/\/x$/, "");
    if (!data.gallery.every((url) => isAllowedImageUrl(url, base))) {
      throw new Error("사진은 이 화면에서 올린 사진만 사용할 수 있어요.");
    }
    const { data: count, error } = await supabaseAdmin.rpc("admin_save_tour_content", {
      p_title: data.title,
      p_gallery: data.gallery,
      p_summary: data.summary,
      p_theme: data.theme,
      p_region: data.region,
      p_stops: data.stops.map((s) => ({
        place: s.place,
        start_time: s.startTime,
        end_time: s.endTime,
        description: s.description,
        tags: s.tags,
      })),
      p_included: data.included,
      p_excluded: data.excluded,
      p_dismissal_place: data.dismissalPlace,
      p_dismissal_time: data.dismissalTime,
    });
    if (error) {
      const key = Object.keys(SAVE_ERRORS).find((k) => error.message.includes(k));
      throw new Error(key ? (SAVE_ERRORS[key] as string) : "콘텐츠를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    return { appliedCount: count ?? 0 };
  });
