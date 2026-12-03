import { Flag } from "lucide-react";
import type { BoardingPoint } from "@/lib/boarding-points";

/** 승차지 현장 사진과 "버스 찾는 법" 안내. 사진·안내가 없으면 기본 표지 안내만 보여줍니다. */
export function BoardingFindGuide({
  point,
  alwaysShowSign = false,
}: {
  point: Pick<BoardingPoint, "place" | "photo_url" | "find_tip">;
  alwaysShowSign?: boolean;
}) {
  if (!point.photo_url && !point.find_tip && !alwaysShowSign) return null;
  return (
    <div className="mt-3 space-y-2">
      {point.photo_url && (
        <img
          src={point.photo_url}
          alt={`${point.place} 승차 위치 사진`}
          loading="lazy"
          className="aspect-video w-full rounded-lg border border-border object-cover"
        />
      )}
      {point.find_tip && (
        <p className="rounded-lg border border-border/80 bg-secondary/60 px-3 py-2 text-xs font-medium text-foreground">
          {point.find_tip}
        </p>
      )}
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        버스 전면의 &lsquo;재미로여행&rsquo; 행선판과 인솔자 안내 표식을 확인해 주세요.
      </p>
    </div>
  );
}
