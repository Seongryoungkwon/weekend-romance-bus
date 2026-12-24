import type { Leg } from "@/lib/group-travel";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ClipboardCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { RosterView } from "@/components/roster-view";
import { Button } from "@/components/ui/button";
import type { RosterRow } from "@/lib/roster";
import { getRosterByToken, setCheckInByToken, type RosterData } from "@/lib/roster.functions";

export const Route = createFileRoute("/guide/$token")({
  staticData: { sitemap: "exclude-subtree" },
  ssr: false,
  head: () => ({
    meta: [
      { title: "탑승자 명단 | 재미로여행 가이드" },
      { name: "description", content: "재미로여행 가이드·기사님 전용 탑승자 명단" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
      { property: "og:title", content: "재미로여행 가이드 명단" },
      { property: "og:description", content: "가이드·기사님 전용 페이지입니다." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GuidePage,
});

function GuidePage() {
  const { token } = Route.useParams();
  const getFn = useServerFn(getRosterByToken);
  const checkFn = useServerFn(setCheckInByToken);
  const [roster, setRoster] = useState<RosterData | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  async function load() {
    try {
      setRoster(await getFn({ data: { token } }));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function toggle(row: RosterRow, leg: Leg) {
    if (
      leg === "outbound" &&
      row.checkedIn &&
      row.legs?.length &&
      !confirm("첫 탑승을 해제하면 이후 구간과 여행여권 도장도 사라져요. 계속할까요?")
    )
      return;
    setPending(row.id);
    try {
      await checkFn({ data: { token, reservationId: row.id, checked: !row.checkedIn, leg } });
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-navy px-2.5 py-1 text-xs font-semibold text-navy-foreground">
          <ClipboardCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          재미로여행 · 현장 인솔/승무원 전용 명단
        </span>
        {roster && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={load}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            새로고침
          </Button>
        )}
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/25 bg-card p-6 text-center shadow-soft">
          <p className="text-sm font-medium text-foreground">{error}</p>
        </div>
      ) : !roster ? (
        <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">
          현장 탑승 명단을 불러오는 중입니다…
        </p>
      ) : (
        <RosterView key={roster.tourId} {...roster} onToggle={toggle} pendingId={pending} />
      )}
    </div>
  );
}
