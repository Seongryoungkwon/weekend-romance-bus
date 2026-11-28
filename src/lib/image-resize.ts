/** 업로드 전에 브라우저에서 사진을 줄이고 다시 인코딩합니다. 캔버스를 거치므로 위치정보(EXIF)가 남지 않습니다. */
export const MAX_IMAGE_EDGE = 1600;
export const IMAGE_QUALITY = 0.82;

export type EncodedImage = { blob: Blob; contentType: "image/webp" | "image/jpeg" };

/** 긴 변이 max 이하가 되도록 비율을 유지한 크기. 작은 사진은 키우지 않습니다. */
export function fitWithin(width: number, height: number, max = MAX_IMAGE_EDGE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

type Drawable = { source: CanvasImageSource; width: number; height: number; release: () => void };

async function decode(file: File): Promise<Drawable> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error("이 사진 형식은 열 수 없어요. JPG·PNG·WebP 사진을 올려 주세요.");
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, IMAGE_QUALITY));
}

/** 긴 변 1600px 이하의 WebP(미지원 브라우저는 JPEG)로 다시 인코딩합니다. 원본 파일은 그대로 쓰지 않습니다. */
export async function reencodeImage(file: File): Promise<EncodedImage> {
  if (!file.type.startsWith("image/")) throw new Error("사진 파일만 올릴 수 있어요.");
  const image = await decode(file);
  try {
    const size = fitWithin(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("이 브라우저에서는 사진을 변환할 수 없어요.");
    ctx.drawImage(image.source, 0, 0, size.width, size.height);
    const webp = await toBlob(canvas, "image/webp");
    if (webp && webp.type === "image/webp") return { blob: webp, contentType: "image/webp" };

    // WebP를 만들지 못하는 브라우저: 투명 영역을 흰색으로 채워 JPEG로 저장합니다.
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size.width, size.height);
    const jpeg = await toBlob(canvas, "image/jpeg");
    if (!jpeg || jpeg.type !== "image/jpeg") throw new Error("사진을 변환하지 못했어요.");
    return { blob: jpeg, contentType: "image/jpeg" };
  } finally {
    image.release();
  }
}
