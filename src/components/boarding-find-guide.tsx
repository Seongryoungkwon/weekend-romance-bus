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
          className="aspect-video w-full rounded-xl object-cover"
        />
      )}
      {point.find_tip && <p className="rounded-xl bg-secondary p-3 text-sm">{point.find_tip}</p>}
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <Flag className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        버스 앞유리의 &lsquo;낭만버스&rsquo; 안내판과 가이드의 주황색 깃발을 찾아 주세요.
      </p>
    </div>
  );
}
