import { z } from "zod";

/** 대표사진이 없는 투어에 보여주는 기본 이미지 */
export const DEFAULT_COVER = "/images/hero-bus.jpg";
export const TOUR_IMAGE_BUCKET = "tour-images";
export const MAX_GALLERY_PHOTOS = 12;

/** 대표사진이 비어 있으면 기본 이미지를 돌려줍니다. */
export function coverOrDefault(cover: string | null | undefined): string {
  const value = (cover ?? "").trim();
  return value === "" ? DEFAULT_COVER : value;
}

/** 대표사진이 없거나 로컬 기본 이미지면 '사진 미등록'입니다. */
export function isPhotoMissing(cover: string | null | undefined): boolean {
  return coverOrDefault(cover) === DEFAULT_COVER;
}

/** 줄 단위 입력을 빈 줄 없는 목록으로 바꿉니다. */
export function linesToList(text: string): string[] {
  return text.split("\n").map((line) => line.trim()).filter((line) => line !== "");
}

/** 쉼표로 구분한 태그 입력을 목록으로 바꿉니다. */
export function tagsToList(text: string): string[] {
  return text.split(",").map((tag) => tag.trim()).filter((tag) => tag !== "");
}

/** 목록에서 한 칸 위/아래로 옮긴 새 목록. 범위를 벗어나면 그대로 돌려줍니다. */
export function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item as T);
  return next;
}

/** 사진 주소는 사진 저장소에 올린 파일이거나, 앱에 들어 있는 기존 이미지여야 합니다. */
export function isAllowedImageUrl(url: string, bucketPublicBase: string): boolean {
  if (/^\/images\/[A-Za-z0-9._/-]+$/.test(url) && !url.includes("..")) return true;
  return bucketPublicBase !== "" && url.startsWith(`${bucketPublicBase}/`) && !url.includes("..");
}

const timeSchema = z
  .string()
  .trim()
  .regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, "시각은 09:30 형태로 입력해 주세요.");

export const tourStopSchema = z.object({
  place: z.string().trim().min(1, "코스 장소 이름을 입력해 주세요.").max(100),
  startTime: timeSchema,
  endTime: timeSchema,
  description: z.string().trim().max(500),
  tags: z.array(z.string().trim().min(1).max(20)).max(8),
});

export const tourContentSchema = z.object({
  title: z.string().min(1).max(100),
  gallery: z
    .array(z.string().min(1).max(500))
    .min(1, "사진을 1장 이상 등록해 주세요.")
    .max(MAX_GALLERY_PHOTOS, `사진은 ${MAX_GALLERY_PHOTOS}장까지 등록할 수 있어요.`),
  summary: z.string().trim().max(200),
  theme: z.string().trim().min(1, "테마를 선택해 주세요.").max(30),
  region: z.string().trim().min(1, "지역을 입력해 주세요.").max(50),
  stops: z.array(tourStopSchema).max(30),
  included: z.array(z.string().trim().min(1).max(100)).max(30),
  excluded: z.array(z.string().trim().min(1).max(100)).max(30),
  dismissalPlace: z.string().trim().max(100),
  dismissalTime: z.string().trim().max(10),
});

export type TourStopContent = z.infer<typeof tourStopSchema>;
export type TourContent = Omit<z.infer<typeof tourContentSchema>, "title">;
