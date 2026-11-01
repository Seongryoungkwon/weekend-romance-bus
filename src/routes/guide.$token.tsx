import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RosterView } from "@/components/roster-view";
import { Button } from "@/components/ui/button";
import type { RosterRow } from "@/lib/roster";
import { getRosterByToken, setCheckInByToken, type RosterData } from "@/lib/roster.functions";

export const Route = createFileRoute("/guide/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "탑승자 명단 | 낭만버스 가이드" },
      { name: "description", content: "낭만버스 가이드·기사님 전용 탑승자 명단" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
      { property: "og:title", content: "낭만버스 가이드 명단" },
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

  async function toggle(row: RosterRow) {
    setPending(row.id);
    try {
      await checkFn({ data: { token, reservationId: row.id, checked: !row.checkedIn } });
      setRoster((r) => r && { ...r, rows: r.rows.map((x) => (x.id === row.id ? { ...x, checkedIn: !x.checkedIn } : x)) });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <p className="mb-3 text-sm text-muted-foreground">낭만버스 · 가이드/기사님 전용</p>
      {error ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-center">{error}</p>
      ) : !roster ? (
        <p className="p-6 text-center text-muted-foreground">명단을 불러오는 중…</p>
      ) : (
        <>
          <RosterView {...roster} onToggle={toggle} pendingId={pending} />
          <Button variant="outline" className="mt-4 w-full" onClick={load}>
            새로고침
          </Button>
        </>
      )}
    </main>
  );
}
