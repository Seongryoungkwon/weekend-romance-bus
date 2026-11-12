import { ArrowRight, Clock, MapPin } from "lucide-react";
import { kakaoMapUrl, naverMapUrl, type BoardingPoint } from "@/lib/boarding-points";
import { MEETING_NOTICE } from "@/lib/refund-policy";
import { BoardingFindGuide } from "@/components/boarding-find-guide";

function MapButtons({ point }: { point: BoardingPoint }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <a
        href={naverMapUrl(point)}
        target="_blank"
        rel="noreferrer"
        className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
      >
        네이버지도에서 보기
      </a>
      <a
        href={kakaoMapUrl(point)}
        target="_blank"
        rel="noreferrer"
        className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-accent"
      >
        카카오맵에서 보기
      </a>
    </div>
  );
}

/** 승차지점 1개면 단일 카드, 여러 개면 시각순 노선으로 보여줍니다. */
export function BoardingPointsCard({
  points,
  fallbackPlace,
  fallbackTime,
}: {
  points: BoardingPoint[];
  fallbackPlace: string;
  fallbackTime: string;
}) {
  if (points.length === 0) {
    return (
      <div className="rounded-2xl border-l-4 border-primary bg-card p-6 shadow-soft">
        <h2 className="flex items-center gap-1.5 text-lg font-bold">
          <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
          집합 · 승차
        </h2>
        <p className="mt-2 text-2xl font-bold">{fallbackTime || "-"}</p>
        <p className="mt-1 text-sm text-muted-foreground">{fallbackPlace}</p>
        <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive">{MEETING_NOTICE}</p>
      </div>
    );
  }

  const single = points.length === 1;
  const first = points[0]!;

  return (
    <div className="rounded-2xl border-l-4 border-primary bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-1.5 text-lg font-bold">
        <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
        {single ? "집합 · 승차" : `승차지점 ${points.length}곳 (노선 순서)`}
      </h2>

      {single ? (
        <>
          <p className="mt-2 text-2xl font-bold">{first.depart_time || fallbackTime || "-"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{first.place}</p>
          {first.address && <p className="text-xs text-muted-foreground">{first.address}</p>}
          <MapButtons point={first} />
          <BoardingFindGuide point={first} />
        </>
      ) : (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium">
            {points.map((point, i) => (
              <span key={point.id} className="inline-flex items-center gap-1.5">
                {i > 0 && <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />}
                <span>
                  {point.place} {point.depart_time && `${point.depart_time} 출발`}
                </span>
              </span>
            ))}
          </p>
          <ol className="mt-4 space-y-4 border-l border-border pl-5">
            {points.map((point) => (
              <li key={point.id} className="relative">
                <span className="absolute -left-[1.6rem] top-1.5 h-3 w-3 rounded-full bg-primary" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  {point.depart_time || "시간 미정"} 출발
                </span>
                <p className="mt-1 font-medium">{point.place}</p>
                {point.address && <p className="text-xs text-muted-foreground">{point.address}</p>}
                <MapButtons point={point} />
                <BoardingFindGuide point={point} />
              </li>
            ))}
          </ol>
        </>
      )}

      <p className="mt-4 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive">{MEETING_NOTICE}</p>
    </div>
  );
}
