import { useId, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createTourImageUploadUrl } from "@/lib/tour-content.functions";
import { UPLOAD_STATUS_LABEL, uploadTourImages, type UploadItem } from "@/lib/tour-image-upload";

/** 사진 1장을 올려 주소를 채우는 입력칸 (승차지 현장 사진용). 이미 저장된 주소는 그대로 유지됩니다. */
export function AdminPhotoField({
  value,
  label,
  onChange,
}: {
  value: string;
  label: string;
  onChange: (url: string) => void;
}) {
  const getUrl = useServerFn(createTourImageUploadUrl);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [item, setItem] = useState<UploadItem | null>(null);
  const [preview, setPreview] = useState<{ url: string; src: string } | null>(null);
  const busy =
    item?.status === "waiting" || item?.status === "resizing" || item?.status === "uploading";

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const uploaded = await uploadTourImages(
      [file],
      (contentType) => getUrl({ data: { contentType, kind: "boarding" } }),
      (items) => setItem(items[0] ?? null),
    );
    const first = uploaded[0];
    if (first) {
      setPreview({ url: first.url, src: first.previewUrl });
      onChange(first.url);
      toast.success("사진을 올렸어요. 저장을 눌러야 반영돼요.");
    } else {
      toast.error(`${file.name} 사진을 올리지 못했어요.`);
    }
  }

  const src = preview && preview.url === value ? preview.src : value;

  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-2.5 rounded-lg border border-input bg-card p-2">
      {value ? (
        <img
          src={src}
          alt={`${label} 미리보기`}
          className="h-12 w-19 rounded-md border border-border/60 object-cover"
        />
      ) : (
        <span className="flex h-12 w-19 items-center justify-center rounded-md bg-muted text-[11px] font-medium text-muted-foreground">
          사진 없음
        </span>
      )}
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap gap-1.5">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={`${label} 파일 선택`}
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {busy ? "업로드 중..." : value ? "교체" : "현장 사진 등록"}
          </Button>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onChange("")}
            >
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
              삭제
            </Button>
          )}
        </div>
        {item && item.status !== "done" && (
          <p
            className={`truncate text-xs ${item.status === "failed" ? "text-destructive" : "text-muted-foreground"}`}
            role="status"
          >
            {item.name}: {UPLOAD_STATUS_LABEL[item.status]}
            {item.error ? ` — ${item.error}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
