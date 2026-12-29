import { ClubAlbum } from "./club-explore";
import { TripPicker } from "./club-trips";
import { Camera } from "lucide-react";
import { val } from "@/lib/club";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CalendarDays,
  Users,
  ClipboardList,
  MessageCircle,
  Wallet,
  CircleDollarSign,
  LayoutGrid,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { readClub, writeClub } from "@/lib/club.functions";
import { clubOp, clubMonth, koreaToday, won, type ClubOp } from "@/lib/club";
import type { MemberAction } from "@/lib/group-travel";
import { Panel, ghost, field, note } from "./group-ui";
import { Form, Copy, TextField, rows, duo, type Tools } from "./club-ui";
import { Dues, Ledger, Splits } from "./club-money";
import { SavingsPlan } from "./club-goal";
import { Schedule, Messages } from "./club-community";

const sections = [
  ["홈", LayoutGrid],
  ["회원", Users],
  ["일정", CalendarDays],
  ["회비", Wallet],
  ["장부", BookOpen],
  ["정산", CircleDollarSign],
  ["소통", MessageCircle],
  ["여행", Camera],
] as const;
type Section = (typeof sections)[number][0];
type Props = {
  groupId: string;
  uid: string;
  send: (v: MemberAction) => Promise<boolean>;
  pending: boolean;
};
export function ClubBenefits() {
  return (
    <Panel title="우리 모임의 한 달">
      {(
        [
          [
            Users,
            "한 번 만든 명부로 매달 회비 관리",
            "초대 링크로 가입을 받고, 앱을 쓰지 않는 회원도 별명으로 관리해요.",
          ],
          [
            CalendarDays,
            "정기 모임과 출석부",
            "일정을 반복 등록하고 회원들의 참석 답변과 당일 출석을 따로 확인해요.",
          ],
          [
            ClipboardList,
            "장부에서 정산까지",
            "회비와 공금은 월별로 마감하고, 개인이 대신 낸 식비는 따로 나눠요.",
          ],
        ] as const
      ).map(([I, title, d]) => (
        <div key={title} className="flex gap-3 border-t pt-4">
          <I className="shrink-0 text-primary" />
          <div>
            <b>{title}</b>
            <p className={note}>{d}</p>
          </div>
        </div>
      ))}
      <div className={rows}>
        <Link className={ghost} to="/groups">
          모임여행과 여행여권 →
        </Link>
        <Link to="/privacy" className="text-sm underline">
          개인정보 처리방침
        </Link>
      </div>
    </Panel>
  );
}
export function ClubDashboard(props: Props) {
  const { groupId, uid, pending } = props;
  const [month, select] = useState(() => koreaToday().slice(0, 7));
  const [tab, pick] = useState<Section>("홈");
  const read = useServerFn(readClub),
    write = useServerFn(writeClub),
    qc = useQueryClient();
  const prefix = ["club", uid, groupId];
  const q = useQuery({
    queryKey: [...prefix, month],
    queryFn: () => read({ data: { groupId, month } }),
    gcTime: 0,
    refetchInterval: 20000,
    retry: false,
  });
  const view = q.data;
  const m = useMutation({
    mutationFn: (data: { revision: number; op: ClubOp }) =>
      write({ data: { groupId, month, ...data } }),
    retry: false,
    onError: (e) => toast.error(e.message),
    onSettled: async (_, __, input) => {
      await qc.invalidateQueries({ queryKey: prefix });
      if (input.op.type === "settings") await qc.invalidateQueries({ queryKey: ["travel", uid] });
    },
  });
  if (q.isError)
    return (
      <Panel title="클럽을 불러오지 못했어요">
        <p role="alert">{q.error.message}</p>
        <button className={ghost} onClick={() => void q.refetch()}>
          다시 확인
        </button>
      </Panel>
    );
  if (!view) return <p role="status">클럽을 열고 있어요…</p>;
  const run = async (op: ClubOp) => {
    if (m.isPending || pending) return false;
    const checked = clubOp.safeParse(op);
    if (!checked.success) {
      toast.error("금액, 날짜, 회원 선택과 빈칸을 확인해 주세요. 투표 항목은 서로 달라야 해요.");
      return false;
    }
    try {
      await m.mutateAsync({ revision: view.revision, op: checked.data });
      toast.success("저장했어요.", { duration: 1200 });
      return true;
    } catch {
      return false;
    }
  };
  const { name, leader, manager, finance: f, me, people } = view;
  const lookup = (id: string) => people.find((p) => p.id === id)?.name ?? "이전 회원";
  const tools: Tools = { view, month, run, lookup };
  const balance = f.opening + f.income + f.dues - f.expense;
  const financeTab = tab === "장부" || tab === "회비" || tab === "정산";
  return (
    <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
      <div className="rounded-3xl bg-navy p-5 text-navy-foreground sm:p-7">
        <div className={rows}>
          <div>
            <p className="mb-1 text-sm text-sky-200">
              {lookup(me)} · {leader ? "총무" : manager ? "운영진" : "회원"} · 활동 회원{" "}
              {people.filter((p) => !p.archived).length}명
            </p>
            <h2 className="text-2xl font-bold tracking-tight">{name}</h2>
          </div>
          <input
            aria-label="조회 월"
            className="min-h-11 max-w-full rounded-xl bg-white px-3 text-base font-semibold text-navy"
            type="month"
            min="2000-01"
            max="2099-12"
            disabled={m.isPending}
            value={month}
            onChange={(e) => {
              if (clubMonth.safeParse(e.target.value).success) select(e.target.value);
            }}
          />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            [month + " 잔액", won(balance)],
            ["이달 걷은 회비", won(f.dues)],
            ["미납 합계 · 이월 포함", won(f.outstanding)],
          ].map(([k, v], i) => (
            <div
              key={k}
              className={
                "rounded-xl bg-white/10 p-3 " + (i === 2 ? "col-span-2 sm:col-span-1" : "")
              }
            >
              <p className="text-xs text-sky-100">{k}</p>
              <b className="text-lg tabular-nums">{v}</b>
            </div>
          ))}
        </div>
      </div>
      <nav
        aria-label="클럽 메뉴"
        className="grid grid-cols-4 gap-1 rounded-2xl border bg-card p-1 sm:grid-cols-8"
      >
        {sections.map(([s, I]) => (
          <button
            key={s}
            aria-pressed={s === tab}
            disabled={m.isPending}
            onClick={() => pick(s)}
            className={
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-sm font-bold " +
              (s === tab ? "bg-primary text-primary-foreground" : "hover:bg-secondary")
            }
          >
            <I size={17} />
            {s}
          </button>
        ))}
      </nav>
      {financeTab && (
        <p className="rounded-xl bg-secondary p-3 text-sm leading-relaxed">
          {view.locked ? "마감된 달입니다. 장부에서 최근 마감부터 해제하세요. " : ""}실제 통장과
          연결되지 않아요. 입출금은 직접 확인한 뒤 기록하세요. 개인 정산은 공금 잔액에서 제외됩니다.
        </p>
      )}
      <fieldset
        className="min-w-0 space-y-4 disabled:opacity-70"
        disabled={m.isPending || pending}
        aria-busy={m.isPending}
        key={month + tab}
      >
        {tab === "여행" && (
          <>
            <TripPicker members={people.filter((p) => !p.archived).length} />
            <ClubAlbum groupId={groupId} uid={uid} />
          </>
        )}
        {tab === "홈" && <Home {...tools} pick={pick} groupId={groupId} />}
        {tab === "회원" && <Members {...tools} {...props} />}
        {tab === "일정" && <Schedule {...tools} />}
        {tab === "소통" && <Messages {...tools} />}
        {tab === "회비" && <Dues {...tools} />}
        {tab === "장부" && <Ledger {...tools} />}
        {tab === "정산" && <Splits {...tools} />}
      </fieldset>
      {m.isPending && (
        <p role="status" className={note}>
          저장 중…
        </p>
      )}
    </div>
  );
}
function Home({
  run,
  view: v,
  month,
  pick,
  groupId,
}: Tools & { pick: (t: Section) => void; groupId: string }) {
  const next = v.events.find((e) => !e.cancelled && e.date >= koreaToday());
  const notices = v.posts.filter((p) => p.notice && !p.read.includes(v.me));
  const owed = v.bills.filter((b) => b.amount > b.paid);
  const unsettled = v.splits
    .filter((s) => !s.cancelled)
    .flatMap((s) => s.parts)
    .filter((p) => !p.settled);
  const tasks: [Section, string][] = [
    [
      "회원",
      v.waiting.length
        ? "가입 승인 대기 " + v.waiting.length + "명"
        : v.leader
          ? "회원 초대 및 명부 관리"
          : "함께하는 회원 보기",
    ],
    [
      "일정",
      next
        ? next.date + " " + next.time + " · " + next.title
        : "다가오는 일정 " + (v.manager ? "등록하기" : "확인하기"),
    ],
    [
      "회비",
      v.leader
        ? owed.length
          ? "미납 " + owed.length + "건 · 남은 회비 확인"
          : "이달 회비 청구 및 수납"
        : "내가 더 낼 회비 " + won(owed.reduce((n, b) => n + b.amount - b.paid, 0)),
    ],
    ["정산", "미완료 개인 정산 " + unsettled.length + "건"],
    [
      "소통",
      "안 읽은 공지 " +
        notices.length +
        "건 · 진행 중인 투표 " +
        v.polls.filter((p) => !p.closed).length +
        "개",
    ],
  ];
  return (
    <div className={duo}>
      <Panel title={month + " · 할 일"}>
        {tasks.map(([s, t]) => (
          <button
            key={s}
            onClick={() => pick(s)}
            className="flex min-h-11 w-full items-center justify-between gap-3 border-b pb-2 text-left text-sm font-medium"
          >
            <span>{t}</span>
            <span className="shrink-0 font-bold text-primary">{s} →</span>
          </button>
        ))}
      </Panel>
      <div className="space-y-4">
        <Panel title="최근 공지">
          {v.posts
            .filter((p) => p.notice)
            .slice(0, 2)
            .map((p) => (
              <p className="line-clamp-3 whitespace-pre-wrap text-sm" key={p.id}>
                {p.body}
              </p>
            ))}
          {!v.posts.some((p) => p.notice) && (
            <p className={note}>소통에서 공지와 투표를 한곳에 모아 보세요.</p>
          )}
          <button className={ghost} onClick={() => pick("소통")}>
            공지와 대화 보기
          </button>
        </Panel>
        <SavingsPlan view={v} run={run} month={month} />
        <Panel title="우리 모임의 다음 여행">
          <p className={note}>
            같은 모임에서 여행 날짜를 고르고 좌석을 준비하세요. 여행비는 각자 결제하고 여행여권을
            모아요.
          </p>
          <Link to="/groups" search={{ group: groupId }} className={ghost}>
            모임여행과 여행여권 →
          </Link>
        </Panel>
      </div>
    </div>
  );
}
function Members({ view: v, run, groupId, send }: Tools & Props) {
  const [filter, setFilter] = useState("");
  return (
    <div className={duo}>
      <div className="space-y-4">
        {v.leader && v.invite && (
          <Panel title="초대와 가입 승인">
            <div className={rows}>
              <Copy label="초대 링크 복사" text={location.origin + "/club?invite=" + v.invite} />
              <button
                className={ghost}
                onClick={() => {
                  if (
                    confirm(
                      "기존 링크가 만료되고 승인 대기 중인 신청도 모두 취소됩니다. 새로 만들까요?",
                    )
                  )
                    void send({ action: "rotate", groupId });
                }}
              >
                링크 재발급
              </button>
            </div>
            {v.waiting.length === 0 && (
              <p className={note}>가입 신청이 오면 별명을 확인하고 승인하세요.</p>
            )}
            {v.waiting.map((p) => (
              <div key={p.id} className={rows}>
                <b>{p.name}</b>
                <div className="flex gap-2">
                  <button
                    className={ghost}
                    onClick={() => void send({ action: "accept", groupId, member: p.id })}
                  >
                    승인
                  </button>
                  <button
                    className={ghost}
                    onClick={() => {
                      if (confirm("이 신청을 거절할까요?"))
                        void send({ action: "reject", groupId, member: p.id });
                    }}
                  >
                    거절
                  </button>
                </div>
              </div>
            ))}
          </Panel>
        )}
        <Panel title={"회원 명부 · " + v.people.filter((p) => !p.archived).length + "명"}>
          <input
            className={field}
            aria-label="별명 검색"
            placeholder="별명 검색"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {v.people
            .filter((p) => p.name.includes(filter))
            .map((p) => (
              <div key={p.id} className={rows + " border-b pb-2"}>
                <div>
                  <strong>
                    {p.name}
                    {p.id === v.me ? " (나)" : ""}
                  </strong>
                  <p className={note}>
                    {p.owner
                      ? "총무"
                      : p.archived
                        ? "활동 중지"
                        : p.offline
                          ? "오프라인"
                          : v.staff.includes(p.id)
                            ? "운영진"
                            : "회원"}
                  </p>
                </div>
                {v.leader && !p.owner && !p.offline && (
                  <button
                    className={ghost}
                    onClick={() => {
                      if (
                        confirm(
                          p.archived
                            ? "클럽 이용을 다시 허용할까요?"
                            : "클럽 접근과 운영진 권한을 중지합니다. 모임여행 참여와 기존 예약은 유지됩니다.",
                        )
                      )
                        void run({ type: "pause", id: p.id });
                    }}
                  >
                    {p.archived ? "활동 재개" : "클럽 이용 중지"}
                  </button>
                )}
                {v.leader && !p.owner && (p.offline || !p.archived) && (
                  <button
                    className={ghost}
                    onClick={() => void run({ type: p.offline ? "archive" : "staff", id: p.id })}
                  >
                    {p.offline
                      ? p.archived
                        ? "복귀"
                        : "활동 중지"
                      : v.staff.includes(p.id)
                        ? "운영진 해제"
                        : "운영진 지정"}
                  </button>
                )}
              </div>
            ))}
          <p className={note}>
            운영진은 일정과 출석, 공지와 투표를 관리해요. 개인별 회비 관리는 총무만 가능해요.
          </p>
        </Panel>
      </div>
      {v.leader && (
        <div className="space-y-4">
          <Panel title="오프라인 회원 추가">
            <p className={note}>
              로그인이 어려운 회원은 동의를 받아 별명으로만 등록하세요. 별도 로그인 권한은 없으며
              같은 분을 중복 등록하지 마세요.
            </p>
            <Form
              button="명부에 추가"
              submit={(f) => run({ type: "guest", name: val(f, "guest") })}
            >
              <TextField name="guest" label="회원 별명" limit={30} />
            </Form>
          </Panel>
          <Panel title="모임 설정">
            <Form
              key={v.name + v.monthly}
              button="설정 저장"
              submit={(f) =>
                run({ type: "settings", name: val(f, "name"), monthly: Number(f.get("monthly")) })
              }
            >
              <label className="block">
                모임 이름
                <input
                  name="name"
                  className={field}
                  maxLength={36}
                  required
                  defaultValue={v.name}
                />
              </label>
              <label className="block">
                기본 월 회비 (원)
                <input
                  className={field}
                  name="monthly"
                  type="number"
                  min={0}
                  max={10000000}
                  required
                  defaultValue={v.monthly}
                />
              </label>
              <p className={note}>앞으로 만들 청구에만 기본값이 적용돼요.</p>
            </Form>
          </Panel>
        </div>
      )}
    </div>
  );
}
