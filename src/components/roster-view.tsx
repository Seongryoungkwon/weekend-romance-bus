import { useMemo } from "react";
import { Check, Download, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFullDate, formatPhone } from "@/lib/format";
import { buildRosterCsv, groupRoster, partyOf, rosterFileName, rosterPartyTotals, type RosterRow, type RosterStop } from "@/lib/roster";

type Props = {
  title: string;
  departDate: string;
  rows: RosterRow[];
  stops: RosterStop[];
  onToggle: (row: RosterRow) => void;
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

export function RosterView({ title, departDate, rows, stops, onToggle, pendingId }: Props) {
  const groups = useMemo(() => groupRoster(rows, stops), [rows, stops]);
  const total = groups.reduce((s, g) => s + g.totalHeadcount, 0);
  const checked = groups.reduce((s, g) => s + g.checkedHeadcount, 0);
  const party = rosterPartyTotals(rows);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">{formatFullDate(departDate)}</p>
        <h2 className="mt-1 text-xl">{title}</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-base">
            탑승 <strong className="text-primary">{checked}</strong> / 총 {total}명
            <span className="mt-1 block text-sm text-muted-foreground" data-testid="roster-party-total">
              성인 {party.adults}명 · 어린이 <strong className="text-foreground">{party.children}명</strong>
            </span>
          </p>
          <Button
            variant="outline"
            disabled={rows.length === 0}
            onClick={() => downloadCsv(buildRosterCsv(groups), rosterFileName(departDate, title))}
          >
            <Download className="h-4 w-4" /> 엑셀(CSV) 다운로드
          </Button>
        </div>
      </div>

      {groups.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-center text-muted-foreground">
          결제 완료된 예약이 아직 없어요.
        </p>
      )}

      {groups.map((g) => (
        <section key={g.place} className="overflow-hidden rounded-2xl border border-border bg-card">
          <header className="flex items-center justify-between gap-2 border-b border-border bg-secondary/50 px-4 py-3">
            <div>
              <p className="font-semibold">{g.place}</p>
              {g.departTime && <p className="text-sm text-muted-foreground">{g.departTime.slice(0, 5)} 출발</p>}
            </div>
            <p className="text-sm">
              {g.checkedHeadcount} / {g.totalHeadcount}명
              {g.childHeadcount > 0 && <span className="block text-right text-xs text-muted-foreground">어린이 {g.childHeadcount}명</span>}
            </p>
          </header>
          <ul className="divide-y divide-border">
            {g.rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                <button
                  type="button"
                  aria-label={`${r.travelerName} 탑승 ${r.checkedIn ? "취소" : "확인"}`}
                  aria-pressed={r.checkedIn}
                  disabled={pendingId === r.id}
                  onClick={() => onToggle(r)}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    r.checkedIn ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"
                  }`}
                >
                  <Check className="h-6 w-6" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {r.travelerName} <span className="text-sm text-muted-foreground">· {r.headcount}명 (성인 {partyOf(r).adults} · 어린이 {partyOf(r).children})</span>
                    {partyOf(r).children > 0 && <span className="ml-1 rounded bg-accent px-1.5 py-0.5 text-sm font-semibold text-accent-foreground">어린이 서류 확인</span>}
                    {r.seats && r.seats.length > 0 && <span className="ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-sm font-semibold text-primary">좌석 {r.seats.join(", ")}번</span>}
                  </p>
                  {r.customerName !== r.travelerName && (
                    <p className="text-xs text-muted-foreground">예약자 {r.customerName}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{r.reservationNumber}</p>
                  {r.note && <p className="mt-1 text-sm">요청: {r.note}</p>}
                </div>
                <a
                  href={`tel:${r.travelerPhone}`}
                  className="flex shrink-0 items-center gap-1 rounded-full border border-border px-3 py-2 text-sm"
                  aria-label={`${r.travelerName}에게 전화`}
                >
                  <Phone className="h-4 w-4" />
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
