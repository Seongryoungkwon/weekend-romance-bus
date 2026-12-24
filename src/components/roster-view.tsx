import { checkpoints, type Leg } from "@/lib/group-travel";
import { useMemo, useState } from "react";
import { Check, Download, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFullDate, formatPhone } from "@/lib/format";
import {
  buildRosterCsv,
  groupRoster,
  partyOf,
  rosterFileName,
  rosterPartyTotals,
  type RosterRow,
  type RosterStop,
} from "@/lib/roster";

type Props = {
  title: string;
  departDate: string;
  rows: RosterRow[];
  stops: RosterStop[];
  onToggle: (row: RosterRow, leg: Leg) => void;
  pendingId?: string | null;
};

function downloadCsv(csv: string, filename: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function RosterView({
  title,
  departDate,
  rows: original,
  stops,
  onToggle,
  pendingId,
}: Props) {
  const [leg, setLeg] = useState<Leg>("outbound");
  const rows = useMemo(
    () =>
      leg === "outbound"
        ? original
        : original.map((r) => ({ ...r, checkedIn: r.legs?.includes(leg) ?? false })),
    [original, leg],
  );
  const groups = useMemo(() => groupRoster(rows, stops), [rows, stops]);
  const total = groups.reduce((s, g) => s + g.totalHeadcount, 0);
  const checked = groups.reduce((s, g) => s + g.checkedHeadcount, 0);
  const party = rosterPartyTotals(rows);
  const ratio = total > 0 ? Math.round((checked / total) * 100) : 0;

  return (
    <div className="space-y-4 tabular-nums">
      <label className="block font-bold">
        구간별 인원 확인
        <select
          className="mt-2 w-full rounded-lg border bg-card p-3"
          value={leg}
          onChange={(e) => setLeg(e.target.value as Leg)}
          disabled={!!pendingId || !original.some((r) => r.legs !== undefined)}
        >
          {Object.entries(checkpoints).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p role="status" className="rounded-lg bg-accent p-3 text-sm font-semibold">
        {checkpoints[leg]} ·{" "}
        {total > checked
          ? "미확인 " + (total - checked) + "명 · 출발 전 실인원을 확인하세요."
          : "명부와 실제 인원을 다시 대조하세요."}
        {leg === "return" && " 귀가 승차를 확인하면 해당 모임 참가자의 여권에 도장이 생깁니다."}
      </p>
      {/* 명단 요약 헤더 */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
        <div className="bg-navy px-4 py-3.5 text-navy-foreground sm:px-5">
          <p className="text-xs font-medium text-navy-foreground/75">
            {formatFullDate(departDate)}
          </p>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-white sm:text-xl">{title}</h2>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-base font-bold text-foreground">
                탑승 확인 <strong className="text-forest">{checked}</strong> / 총 {total}명{" "}
                <span className="text-xs font-semibold text-muted-foreground">({ratio}%)</span>
              </p>
              <span
                className="mt-1 block text-xs text-muted-foreground sm:text-sm"
                data-testid="roster-party-total"
              >
                성인 {party.adults}명 · 어린이{" "}
                <strong className="text-foreground">{party.children}명</strong>
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={rows.length === 0}
              onClick={() =>
                downloadCsv(
                  buildRosterCsv(groups),
                  rosterFileName(departDate, title + "_" + checkpoints[leg]),
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> CSV 다운로드
            </Button>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-forest transition-all"
              style={{ width: `${ratio}%` }}
            />
          </div>
        </div>
      </div>

      {groups.length === 0 && (
        <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
          결제 확정된 탑승 예약 건이 아직 없습니다.
        </p>
      )}

      {groups.map((g) => (
        <section
          key={g.place}
          className="overflow-hidden rounded-xl border border-border bg-card shadow-soft"
        >
          <header className="flex items-center justify-between gap-2 border-b border-border bg-secondary/55 px-4 py-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-foreground">{g.place}</p>
                {g.departTime && (
                  <p className="text-xs font-medium text-muted-foreground">
                    {g.departTime.slice(0, 5)} 정시 출발
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <span className="rounded-md bg-card px-2 py-0.5 text-xs font-bold text-foreground shadow-2xs">
                {g.checkedHeadcount} / {g.totalHeadcount}명
              </span>
              {g.childHeadcount > 0 && (
                <span className="mt-0.5 block text-[11px] font-medium text-muted-foreground">
                  어린이 {g.childHeadcount}명
                </span>
              )}
            </div>
          </header>

          <ul className="divide-y divide-border">
            {g.rows.map((r) => (
              <li
                key={r.id}
                className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                  r.checkedIn ? "bg-forest/5" : ""
                }`}
              >
                <button
                  type="button"
                  aria-label={`${r.travelerName} 탑승 ${r.checkedIn ? "취소" : "확인"}`}
                  aria-pressed={r.checkedIn}
                  disabled={!!pendingId}
                  onClick={() => onToggle(r, leg)}
                  className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 transition ${
                    r.checkedIn
                      ? "border-forest bg-forest text-forest-foreground shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  <Check className="h-5 w-5" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-foreground">{r.travelerName}</span>
                    <span className="text-xs text-muted-foreground">
                      · {r.headcount}명 (성인 {partyOf(r).adults} · 어린이 {partyOf(r).children})
                    </span>
                    {partyOf(r).children > 0 && (
                      <span className="rounded bg-sunset/20 px-1.5 py-0.5 text-[11px] font-bold text-sunset-foreground">
                        어린이 서류 확인
                      </span>
                    )}
                    {r.seats && r.seats.length > 0 && (
                      <span className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                        좌석 {r.seats.join(", ")}번
                      </span>
                    )}
                  </div>
                  {r.customerName !== r.travelerName && (
                    <p className="mt-0.5 text-xs text-muted-foreground">예약자: {r.customerName}</p>
                  )}
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                    {r.reservationNumber}
                  </p>
                  {r.note && (
                    <p className="mt-1 rounded bg-secondary/65 px-2 py-1 text-xs text-foreground">
                      요청: {r.note}
                    </p>
                  )}
                </div>

                <a
                  href={`tel:${r.travelerPhone}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground shadow-2xs transition-colors hover:bg-secondary"
                  aria-label={`${r.travelerName}에게 전화`}
                >
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  <span className="hidden sm:inline">{formatPhone(r.travelerPhone)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
