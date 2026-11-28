import { supabase } from "@/integrations/supabase/client";
import { reencodeImage } from "@/lib/image-resize";
import { TOUR_IMAGE_BUCKET } from "@/lib/tour-content";

export type UploadStatus = "waiting" | "resizing" | "uploading" | "done" | "failed";
export type UploadItem = { name: string; status: UploadStatus; error: string };
export type UploadedImage = { url: string; previewUrl: string };
export type UploadTicket = { path: string; token: string; publicUrl: string };

export const UPLOAD_STATUS_LABEL: Record<UploadStatus, string> = {
  waiting: "대기 중",
  resizing: "사진 줄이는 중",
  uploading: "올리는 중",
  done: "완료",
  failed: "실패",
};

const CONCURRENCY = 3;

/**
 * 사진 여러 장을 줄여서 다시 인코딩한 뒤, 서버가 발급한 서명 URL로 올립니다.
 * 원본 파일을 그대로 올리는 경로는 없습니다. 실패한 파일은 items에 사유와 함께 남습니다.
 */
export async function uploadTourImages(
  files: File[],
  getTicket: (contentType: "image/webp" | "image/jpeg") => Promise<UploadTicket>,
  onChange: (items: UploadItem[]) => void,
): Promise<UploadedImage[]> {
  const items: UploadItem[] = files.map((f) => ({ name: f.name, status: "waiting", error: "" }));
  const results: (UploadedImage | null)[] = files.map(() => null);
  const update = (index: number, patch: Partial<UploadItem>) => {
    const current = items[index];
    if (!current) return;
    items[index] = { ...current, ...patch };
    onChange([...items]);
  };
  onChange([...items]);

  let cursor = 0;
  async function worker() {
    while (cursor < files.length) {
      const index = cursor++;
      const file = files[index];
      if (!file) continue;
      try {
        update(index, { status: "resizing" });
        const encoded = await reencodeImage(file);
        update(index, { status: "uploading" });
        const ticket = await getTicket(encoded.contentType);
        const { error } = await supabase.storage
          .from(TOUR_IMAGE_BUCKET)
          .uploadToSignedUrl(ticket.path, ticket.token, encoded.blob, { contentType: encoded.contentType });
        if (error) throw new Error("사진을 저장소에 올리지 못했어요.");
        results[index] = { url: ticket.publicUrl, previewUrl: URL.createObjectURL(encoded.blob) };
        update(index, { status: "done" });
      } catch (e) {
        update(index, { status: "failed", error: e instanceof Error ? e.message : "올리지 못했어요." });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, () => worker()));
  return results.filter((r): r is UploadedImage => r !== null);
}
