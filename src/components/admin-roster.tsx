import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ClipboardList, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RosterView } from "@/components/roster-view";
import { formatShortDate } from "@/lib/format";
import type { RosterRow } from "@/lib/roster";
import {
  getRosterForAdmin,
  issueGuideLink,
  listRosterTours,
  setCheckInByAdmin,
  type RosterData,
  type RosterTourOption,
} from "@/lib/roster.functions";

export function AdminRoster({ code }: { code: string }) {
  const listFn = useServerFn(listRosterTours);
  const getFn = useServerFn(getRosterForAdmin);
  const issueFn = useServerFn(issueGuideLink);
  const checkFn = useServerFn(setCheckInByAdmin);
  const [tours, setTours] = useState<RosterTourOption[] | null>(null);
  const [tourId, setTourId] = useState("");
  const [roster, setRoster] = useState<RosterData | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  async function loadTours() {
    try {
      setTours(await listFn({ data: { code } }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function open(id: string) {
    setTourId(id);
    setRoster(null);
    if (!id) return;
    try {
      const res = await getFn({ data: { code, tourId: id } });
      setRoster(res.roster);
      setToken(res.guideToken);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function toggle(row: RosterRow) {
    setPending(row.id);
    try {
      await checkFn({ data: { code, tourId, reservationId: row.id, checked: !row.checkedIn } });
      setRoster((r) => r && { ...r, rows: r.rows.map((x) => (x.id === row.id ? { ...x, checkedIn: !x.checkedIn } : x)) });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPending(null);
    }
  }

  async function issue() {
    if (token && !window.confirm("새 링크를 만들면 기존 링크는 더 이상 열리지 않아요. 계속할까요?")) return;
    try {
      const res = await issueFn({ data: { code, tourId } });
      setToken(res.token);
      toast.success("가이드용 링크를 만들었어요.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const link = token && typeof window !== "undefined" ? `${window.location.origin}/guide/${token}` : "";

  return (
    <section className="mt-10 space-y-4">
      <h2 className="flex items-center gap-2 text-2xl">
        <ClipboardList className="h-5 w-5 text-primary" /> 탑승자 명단
      </h2>
      {!tours ? (
        <Button onClick={loadTours}>명단 불러오기</Button>
      ) : (
        <select
          aria-label="투어 선택"
          value={tourId}
          onChange={(e) => open(e.target.value)}
          className="h-14 w-full rounded-xl border border-input bg-background px-3 text-base"
        >
          <option value="">투어 회차를 선택하세요</option>
          {tours.map((t) => (
            <option key={t.id} value={t.id}>
              {formatShortDate(t.departDate)} · {t.title}
            </option>
          ))}
        </select>
      )}

      {roster && (
        <>
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <p className="font-medium">가이드·기사님용 링크</p>
            <p className="text-sm text-muted-foreground">
              로그인 없이 휴대폰으로 명단을 보고 탑승 체크할 수 있어요. 출발 다음 날까지 열려요. 링크를 아는 사람은 누구나 연락처를 볼 수 있으니 담당자에게만 보내 주세요.
            </p>
            {link && <p className="break-all rounded-lg bg-secondary/60 p-2 text-sm">{link}</p>}
            <div className="flex flex-wrap gap-2">
              {link && (
                <Button
                  variant="outline"
                  onClick={() => navigator.clipboard.writeText(link).then(() => toast.success("링크를 복사했어요."))}
                >
                  <Copy className="h-4 w-4" /> 링크 복사
                </Button>
              )}
              <Button variant={link ? "ghost" : "default"} onClick={issue}>
                <RefreshCw className="h-4 w-4" /> {link ? "새 링크로 바꾸기" : "링크 만들기"}
              </Button>
            </div>
          </div>
          <RosterView {...roster} onToggle={toggle} pendingId={pending} />
        </>
      )}
    </section>
  );
}
