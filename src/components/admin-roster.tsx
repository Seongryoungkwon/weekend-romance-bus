import type { Leg } from "@/lib/group-travel";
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

export function AdminRoster() {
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
      setTours(await listFn({ data: {} }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function open(id: string) {
    setTourId(id);
    setRoster(null);
    if (!id) return;
    try {
      const res = await getFn({ data: { tourId: id } });
      setRoster(res.roster);
      setToken(res.guideToken);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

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
      await checkFn({ data: { tourId, reservationId: row.id, checked: !row.checkedIn, leg } });
      const updated = await getFn({ data: { tourId } });
      setRoster((current) => (current?.tourId === tourId ? updated.roster : current));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPending(null);
    }
  }

  async function issue() {
    if (token && !window.confirm("새 링크를 만들면 기존 링크는 더 이상 열리지 않아요. 계속할까요?"))
      return;
    try {
      const res = await issueFn({ data: { tourId } });
      setToken(res.token);
      toast.success("가이드용 링크를 만들었어요.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const link =
    token && typeof window !== "undefined" ? `${window.location.origin}/guide/${token}` : "";

  return (
    <section className="mt-6 space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <ClipboardList className="h-5 w-5 text-primary" /> 회차별 탑승자 명단 · 현장 링크 발급
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            현장 가이드·승무원에게 로그인 없는 일회용 명단 확인 링크를 발급합니다.
          </p>
        </div>
        {!tours && (
          <Button size="sm" onClick={loadTours}>
            회차 목록 불러오기
          </Button>
        )}
      </div>

      {tours && (
        <select
          aria-label="투어 선택"
          value={tourId}
          onChange={(e) => open(e.target.value)}
          className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium shadow-2xs focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
        >
          <option value="">명단을 조회할 회차를 선택하세요</option>
          {tours.map((t) => (
            <option key={t.id} value={t.id}>
              {formatShortDate(t.departDate)} · {t.title}
            </option>
          ))}
        </select>
      )}

      {roster && (
        <>
          <div className="space-y-2.5 rounded-lg border border-border bg-secondary/35 p-4">
            <p className="text-sm font-bold">가이드·기사님 전용 현장 체크인 링크</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              별도 로그인 없이 탑승 체크가 가능하며 출발 익일 자정에 자동 만료됩니다. 개인정보
              보호를 위해 담당 승무원에게만 전달해 주세요.
            </p>
            {link && (
              <p className="break-all rounded-md border border-border bg-card px-3 py-2 font-mono text-xs">
                {link}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {link && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(link)
                      .then(() => toast.success("링크를 복사했어요."))
                  }
                >
                  <Copy className="h-3.5 w-3.5" /> 링크 복사
                </Button>
              )}
              <Button size="sm" variant={link ? "ghost" : "default"} onClick={issue}>
                <RefreshCw className="h-3.5 w-3.5" />{" "}
                {link ? "새 링크 재발급 (기존 만료)" : "전용 링크 발급"}
              </Button>
            </div>
          </div>
          <RosterView key={roster.tourId} {...roster} onToggle={toggle} pendingId={pending} />
        </>
      )}
    </section>
  );
}
