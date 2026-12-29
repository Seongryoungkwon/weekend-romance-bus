import { useState } from "react";
import { BookOpen, CalendarDays, CircleDollarSign, RotateCcw, Wallet } from "lucide-react";
import { toast } from "sonner";
import { clubOp } from "@/lib/club";
import { projectClub, reduceClub } from "@/lib/club-engine";
import { exampleClub, exampleMonth, exampleRole } from "@/lib/club-preview";
import { Schedule } from "./club-community";
import { Dues, Ledger, Splits } from "./club-money";
import { ClubSummary, type Tools } from "./club-ui";

const sections = [
  ["장부", BookOpen, Ledger],
  ["회비", Wallet, Dues],
  ["일정·출석", CalendarDays, Schedule],
  ["정산", CircleDollarSign, Splits],
] as const;

export function ClubPreview() {
  const [record, setRecord] = useState(exampleClub);
  const [leader, setLeader] = useState(true);
  const [month, select] = useState(exampleMonth);
  const [tab, setTab] = useState<(typeof sections)[number]>(sections[0]);
  const Panel = tab[2];
  const actor = exampleRole(record, leader);
  const view = projectClub(actor, month);
  const tools: Tools = {
    view,
    month,
    lookup: (id) => view.people.find((p) => p.id === id)?.name ?? "이전 회원",
    async run(op) {
      const parsed = clubOp.safeParse(op);
      if (!parsed.success) {
        toast.error("금액과 날짜, 입력한 내용을 다시 확인해 주세요.");
        return false;
      }
      try {
        const { state } = reduceClub(actor, month, parsed.data);
        setRecord({ ...record, payload: state });
        toast.success("연습용 장부에만 반영했어요.");
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "입력 내용을 확인해 주세요.");
        return false;
      }
    },
  };
  function reset() {
    setRecord(exampleClub());
    select(exampleMonth);
    setLeader(true);
    setTab(sections[0]);
  }
  return (
    <section id="club-demo" className="min-w-0 scroll-mt-24 space-y-4 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">모임 장부 미리 보기</h2>
        <button
          onClick={reset}
          className="flex min-h-11 items-center gap-2 rounded-xl px-2 font-semibold text-primary hover:bg-secondary"
        >
          <RotateCcw size={17} />
          처음으로
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base leading-relaxed text-muted-foreground">
          실제 통장과 연결되지 않는 연습용 모임이에요.
          <br />
          연습한 내용은 새로고침하면 사라져요.
        </p>
        <div className="grid w-full grid-cols-2 rounded-xl bg-secondary p-1 sm:w-auto">
          {["총무로 보기", "회원으로 보기"].map((role, i) => (
            <button
              key={role}
              aria-pressed={leader === (i === 0)}
              onClick={() => setLeader(i === 0)}
              className="min-h-12 rounded-lg px-2 font-bold aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:px-5"
            >
              {role}
            </button>
          ))}
        </div>
      </div>
      <ClubSummary {...tools} select={select} pending={false} />
      <nav
        aria-label="장부 체험 메뉴"
        className="grid grid-cols-4 gap-1 rounded-2xl border bg-card p-1"
      >
        {sections.map((item) => {
          const [label, Icon] = item;
          return (
            <button
              key={label}
              onClick={() => setTab(item)}
              aria-pressed={tab === item}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl text-sm font-bold hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:flex-row sm:gap-2 sm:text-lg"
            >
              <Icon size={20} />
              {label}
            </button>
          );
        })}
      </nav>
      <Panel key={tab[0] + month + view.me} {...tools} />
    </section>
  );
}
