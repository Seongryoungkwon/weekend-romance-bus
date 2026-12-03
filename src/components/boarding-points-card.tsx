import { ArrowRight, Clock, ExternalLink, MapPin } from "lucide-react";
import { kakaoMapUrl, naverMapUrl, type BoardingPoint } from "@/lib/boarding-points";
import { MEETING_NOTICE } from "@/lib/refund-policy";
import { BoardingFindGuide } from "@/components/boarding-find-guide";

function MapButtons({ point }: { point: BoardingPoint }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      <a
        href={naverMapUrl(point)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
      >
        네이버지도
        <ExternalLink className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
      </a>
      <a
        href={kakaoMapUrl(point)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
      >
        카카오맵
        <ExternalLink className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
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
      <div className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-base font-bold">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            집합 · 승차 안내
          </h2>
          <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
            출발 지점
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{fallbackTime || "-"}</p>
        <p className="mt-1 text-sm font-medium text-foreground">{fallbackPlace}</p>
        <p className="mt-4 rounded-lg border border-destructive/20 bg-destructive/8 p-3 text-xs font-medium text-destructive">
          {MEETING_NOTICE}
        </p>
      </div>
    );
  }

  const single = points.length === 1;
  const first = points[0]!;

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-base font-bold">
          <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
          {single ? "집합 · 승차 안내" : `승차 노선 (${points.length}개 정류장)`}
        </h2>
        <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
          정시 출발
        </span>
      </div>

      {single ? (
        <>
          <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">
            {first.depart_time || fallbackTime || "-"}
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">{first.place}</p>
          {first.address && <p className="mt-0.5 text-xs text-muted-foreground">{first.address}</p>}
          <MapButtons point={first} />
          <BoardingFindGuide point={first} />
        </>
      ) : (
        <>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-lg bg-secondary/60 px-3 py-2 text-xs font-semibold tabular-nums">
            {points.map((point, i) => (
              <span key={point.id} className="inline-flex items-center gap-1.5">
                {i > 0 && (
                  <ArrowRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                )}
                <span>
                  {point.place} {point.depart_time && `(${point.depart_time})`}
                </span>
              </span>
            ))}
          </p>
          <ol className="mt-4 space-y-4 border-l-2 border-border pl-4">
            {points.map((point) => (
              <li key={point.id} className="relative">
                <span
                  className="absolute -left-[1.35rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-primary bg-card"
                  aria-hidden="true"
                />
                <span className="inline-flex items-center gap-1 text-xs font-bold text-primary tabular-nums">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {point.depart_time || "시간 미정"} 출발
                </span>
                <p className="mt-0.5 text-sm font-semibold text-foreground">{point.place}</p>
                {point.address && <p className="text-xs text-muted-foreground">{point.address}</p>}
                <MapButtons point={point} />
                <BoardingFindGuide point={point} />
              </li>
            ))}
          </ol>
        </>
      )}

      <p className="mt-4 rounded-lg border border-destructive/20 bg-destructive/8 p-3 text-xs font-medium text-destructive">
        {MEETING_NOTICE}
      </p>
    </div>
  );
}
