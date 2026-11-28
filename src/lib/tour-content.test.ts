import { describe, expect, it } from "vitest";
import { fitWithin } from "./image-resize";
import {
  DEFAULT_COVER,
  coverOrDefault,
  isAllowedImageUrl,
  isPhotoMissing,
  linesToList,
  moveItem,
  tourContentSchema,
} from "./tour-content";

const base = "https://example.supabase.co/storage/v1/object/public/tour-images";
const valid = {
  title: "가평 나들이",
  gallery: [`${base}/tours/a.webp`],
  summary: "",
  theme: "힐링",
  region: "경기",
  stops: [],
  included: [],
  excluded: [],
  dismissalPlace: "",
  dismissalTime: "",
};

describe("대표사진 기본 이미지", () => {
  it("대표사진이 비어 있으면 기본 이미지를 보여준다", () => {
    expect(coverOrDefault("")).toBe("/images/hero-bus.jpg");
    expect(coverOrDefault(null)).toBe(DEFAULT_COVER);
    expect(coverOrDefault(`${base}/tours/a.webp`)).toBe(`${base}/tours/a.webp`);
  });
  it("대표사진이 없거나 로컬 기본 이미지면 사진 미등록이다", () => {
    expect(isPhotoMissing("")).toBe(true);
    expect(isPhotoMissing("/images/hero-bus.jpg")).toBe(true);
    expect(isPhotoMissing(`${base}/tours/a.webp`)).toBe(false);
  });
});

describe("사진 묶음", () => {
  it("사진은 최소 1장이어야 저장할 수 있다", () => {
    expect(tourContentSchema.safeParse({ ...valid, gallery: [] }).success).toBe(false);
    expect(tourContentSchema.safeParse(valid).success).toBe(true);
  });
  it("위/아래로 옮기면 맨 앞 사진(대표)이 바뀐다", () => {
    expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"]);
  });
  it("저장소에 올린 사진과 앱 기본 이미지만 허용한다", () => {
    expect(isAllowedImageUrl(`${base}/tours/a.webp`, base)).toBe(true);
    expect(isAllowedImageUrl("/images/tour-gapyeong.jpg", base)).toBe(true);
    expect(isAllowedImageUrl("https://evil.example.com/a.jpg", base)).toBe(false);
    expect(isAllowedImageUrl("javascript:alert(1)", base)).toBe(false);
  });
});

describe("입력 정리", () => {
  it("줄 단위 목록에서 빈 줄을 뺀다", () => {
    expect(linesToList(" 왕복 버스 \n\n입장료\n  ")).toEqual(["왕복 버스", "입장료"]);
  });
  it("코스 시각은 HH:MM 형태만 받는다", () => {
    const stop = { place: "수목원", startTime: "9시", endTime: "", description: "", tags: [] };
    expect(tourContentSchema.safeParse({ ...valid, stops: [stop] }).success).toBe(false);
    expect(tourContentSchema.safeParse({ ...valid, stops: [{ ...stop, startTime: "09:00" }] }).success).toBe(true);
  });
});

describe("업로드 전 사진 크기", () => {
  it("4000x3000 사진은 긴 변 1600px로 줄인다", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  });
  it("작은 사진은 키우지 않는다", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
