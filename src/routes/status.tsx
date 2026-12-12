import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  BusFront,
  CalendarDays,
  CheckCircle2,
  Hourglass,
  Lock,
  MapPin,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatFullDate } from "@/lib/format";
import { useQuery } from "@tanstack/react-query";
import { boardingLabel, boardingPointsQuery } from "@/lib/boarding-points";
import { BoardingFindGuide } from "@/components/boarding-find-guide";
import { CollapsingTitle } from "@/components/collapsing-title";
import {
  DEPARTURE_STAGE_LABEL,
  DEPARTURE_STAGE_MESSAGE,
  getDepartureStatus,
  type DepartureStage,
  type DepartureStatus,
} from "@/lib/departure-status.functions";

export const Route = createFileRoute("/status")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    rnum: typeof search["rnum"] === "string" ? search["rnum"] : "",
  }),
  head: () => ({
    meta: [
      { title: "투어 출발상태 조회 — 재미로여행" },
      {
        name: "description",
        content:
          "예약번호와 연락처 뒷 4자리만 넣으면 내 투어가 출발확정인지 실시간으로 확인할 수 있어요.",
      },
      { property: "og:title", content: "투어 출발상태 조회 — 재미로여행" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "출발확정 · 출발대기 · 마감 상태를 예약번호로 바로 확인하세요.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StatusPage,
});

const STAGE_STYLE: Record<
  DepartureStage,
  { badge: string; iconWrap: string; Icon: typeof CheckCircle2 }
> = {
  confirmed: {
    badge: "bg-forest text-forest-foreground",
    iconWrap: "bg-forest/12 text-forest",
    Icon: CheckCircle2,
  },
  waiting: {
    badge: "bg-primary text-primary-foreground",
    iconWrap: "bg-accent text-primary",
    Icon: Hourglass,
  },
  closed: {
    badge: "bg-muted text-muted-foreground",
    iconWrap: "bg-secondary text-muted-foreground",
    Icon: Lock,
  },
};

function StatusPage() {
  const { rnum } = Route.useSearch();
  const fetchStatus = useServerFn(getDepartureStatus);
  const [reservationNumber, setReservationNumber] = useState(rnum.toUpperCase());
  const [last4, setLast4] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DepartureStatus | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reservationNumber.trim()) {
      toast.error("예약번호를 입력해 주세요.");
      return;
    }
    if (!/^[0-9]{4}$/.test(last4.trim())) {
      toast.error("연락처 뒷 4자리를 숫자로 입력해 주세요.");
      return;
    }
    setLoading(true);
    try {
      setResult(
        await fetchStatus({
          data: { reservationNumber: reservationNumber.trim(), phoneLast4: last4.trim() },
        }),
      );
    } catch (error) {
      setResult(null);
      toast.error(error instanceof Error ? error.message : "조회에 실패했어요.");
    } finally {
      setLoading(false);
    }
  }

  const style = result ? STAGE_STYLE[result.stage] : null;

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8 sm:py-10">
      <div className="flex items-center gap-2 text-xs font-semibold text-primary">
        <BusFront className="h-4 w-4" aria-hidden="true" />
        실시간 운행 판정 조회
      </div>
      <CollapsingTitle className="mt-1">투어 출발상태 확인</CollapsingTitle>
      <p className="mt-1.5 text-sm text-muted-foreground">
        예약번호와 연락처 끝 4자리만으로 예약하신 회차의 출발확정 여부를 즉시 확인합니다.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-5 space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6"
      >
        <div className="grid gap-3.5 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <Label htmlFor="status-rnum">예약번호</Label>
            <Input
              id="status-rnum"
              className="mt-1.5 font-mono uppercase tabular-nums"
              value={reservationNumber}
              maxLength={30}
              onChange={(e) => setReservationNumber(e.target.value.toUpperCase())}
              placeholder="NB-K7Q2-M9XA"
            />
          </div>
          <div>
            <Label htmlFor="status-last4">연락처 뒷 4자리</Label>
            <Input
              id="status-last4"
              className="mt-1.5 font-mono tracking-widest tabular-nums"
              value={last4}
              maxLength={4}
              inputMode="numeric"
              onChange={(e) => setLast4(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="5678"
            />
          </div>
        </div>
        <Button type="submit" size="lg" className="w-full gap-2" disabled={loading}>
          <Search className="h-4 w-4" aria-hidden="true" />
          {loading ? "운행 상태 조회 중..." : "출발상태 실시간 조회"}
        </Button>
      </form>

      {result && style && (
        <div className="mt-6 rounded-xl border border-border bg-card p-6 text-center shadow-lift tabular-nums">
          <span
            className={`mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl ${style.iconWrap}`}
          >
            <style.Icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="mt-3">
            <span className={`inline-block rounded-md px-3 py-1 text-xs font-bold ${style.badge}`}>
              {DEPARTURE_STAGE_LABEL[result.stage]}
            </span>
          </div>
          <h2 className="mt-3 text-xl font-bold tracking-tight">{result.tourTitle}</h2>
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
            {formatFullDate(result.departDate)}
            {result.meetingTime ? ` · ${result.meetingTime}` : ""}
          </p>
          <p className="mt-4 rounded-lg border border-border/80 bg-secondary/55 p-3.5 text-sm text-foreground">
            {DEPARTURE_STAGE_MESSAGE[result.stage]}
          </p>
        </div>
      )}

      {result && <FindMyBus tourId={result.tourId} boardingPoint={result.boardingPoint} />}

      <p className="mt-8 text-center text-xs text-muted-foreground sm:text-sm">
        상세 예약 정보 열람 및 취소는{" "}
        <Link to="/lookup" className="font-semibold text-primary hover:underline">
          예약 조회 · 취소
        </Link>{" "}
        화면에서 진행해 주세요.
      </p>
    </div>
  );
}

function FindMyBus({ tourId, boardingPoint }: { tourId: string; boardingPoint: string }) {
  const { data: points } = useQuery(boardingPointsQuery(tourId));
  const mine = (points ?? []).find(
    (p) => boardingLabel(p) === boardingPoint || p.place === boardingPoint,
  );
  if (!mine) return null;
  return (
    <section className="mt-5 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-base font-bold">
          <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
          당일 승차 위치 안내
        </h2>
        <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
          예약 정류장
        </span>
      </div>
      <p className="mt-2 text-base font-bold text-foreground tabular-nums">
        {mine.place} {mine.depart_time && `· ${mine.depart_time} 출발`}
      </p>
      {mine.address && <p className="mt-0.5 text-xs text-muted-foreground">{mine.address}</p>}
      <BoardingFindGuide point={mine} alwaysShowSign />
    </section>
  );
}
