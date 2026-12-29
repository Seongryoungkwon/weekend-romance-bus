import { val, ids } from "@/lib/club";
import { useState } from "react";
import { toast } from "sonner";
import { csvRows, won, shareCost } from "@/lib/club";
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogDescription } from "./ui/dialog";
import { Plus } from "lucide-react";
import { Panel, Metric, note, field, ghost, action } from "./group-ui";
import {
  Amount,
  Form,
  Copy,
  PersonPicker,
  TextField,
  DateField,
  rows,
  duo,
  card,
  type Tools,
} from "./club-ui";

const kind = { dues: "회비", income: "수입", expense: "지출" };
function download(name: string, data: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([csvRows(data)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function Dues({ view: v, lookup, month, run }: Tools) {
  const [unpaidOnly, filter] = useState(false);
  const available = v.people.filter(
    (p) => !p.archived && !v.bills.some((b) => b.month === month && b.member === p.id),
  );
  const can = v.leader && !v.locked;
  const remaining = v.bills.filter((b) => b.amount > b.paid);
  return (
    <div className={duo}>
      <div className="space-y-4">
        {can && available.length > 0 && (
          <Panel title="월 회비 청구">
            <p className={note}>
              청구 전인 회원만 보여요. 할인이나 면제 대상은 체크를 풀고, 다른 금액으로 따로 청구할
              수 있어요.
            </p>
            <Form
              button="선택 회원에게 청구"
              submit={(f) => {
                const members = ids(f),
                  amount = Number(f.get("amount"));
                if (!members.length) {
                  toast.error("회원을 한 명 이상 선택하세요.");
                  return Promise.resolve(false);
                }
                if (
                  !confirm(
                    month +
                      " · " +
                      members.length +
                      "명에게 각 " +
                      won(amount) +
                      "을 청구할까요? 총 " +
                      won(members.length * amount) +
                      "입니다. 실제 출금은 없어요.",
                  )
                )
                  return Promise.resolve(false);
                return run({ type: "bill", members, amount });
              }}
            >
              <Amount label="1인당 회비 (원)" initial={v.monthly || undefined} />
              <PersonPicker people={available} />
            </Form>
          </Panel>
        )}
        <Panel title={v.leader ? "이달 청구와 지난 미납" : "내 회비 안내"}>
          {v.leader ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Metric label="청구 건수">{v.bills.length}건</Metric>
                <Metric label="완납 건수">{v.bills.length - remaining.length}건</Metric>
              </div>
              <p className={note}>
                기본 회비는 {won(v.monthly)}입니다. 회원 탭에서 다음 청구의 기본값을 바꿔요. 마감
                후에도 지난 미납은 다음 달에도 표시됩니다. 이번 달에 받으면 이번 달 입금으로
                기록돼요.
              </p>
              <button
                className={ghost}
                onClick={() =>
                  download(month + "-회비", [
                    ["대상 월", "별명", "청구액", "수납액", "남은 금액"],
                    ...v.bills.map((b) => [
                      b.month,
                      lookup(b.member),
                      b.amount,
                      b.paid,
                      b.amount - b.paid,
                    ]),
                  ])
                }
              >
                회비 명부 CSV
              </button>
            </>
          ) : (
            <p className={note}>
              기존 모임통장에 직접 납부한 뒤 총무가 확인하면 반영됩니다. 장부 탭에서 납부 내역을 볼
              수 있어요.
            </p>
          )}
          {v.waived.map((b) => (
            <p className={note} key={b.id}>
              {lookup(b.member)} · {won(b.amount)} 청구 취소 · {b.waived}
            </p>
          ))}
        </Panel>
      </div>
      <Panel
        title={v.leader ? "회원별 납부 현황" : "내 청구와 미납"}
        extra={
          v.leader && (
            <button className={ghost} aria-pressed={unpaidOnly} onClick={() => filter(!unpaidOnly)}>
              {unpaidOnly ? "전체 보기" : "미납만 보기"}
            </button>
          )
        }
      >
        {(!v.bills.length || (unpaidOnly && !remaining.length)) && (
          <p className={note}>{unpaidOnly ? "모두 납부했어요." : "표시할 청구가 없어요."}</p>
        )}
        {(unpaidOnly ? remaining : v.bills).map((b) => {
          const left = b.amount - b.paid,
            who = lookup(b.member);
          return (
            <div className={card} key={b.id}>
              <div className={rows}>
                <b>
                  {who} · {b.month}
                  {b.month < month ? " 미납분" : ""}
                </b>
                <strong className="text-primary">{left ? "남은 금액 " + won(left) : "완납"}</strong>
              </div>
              <p className={note}>
                청구 {won(b.amount)} · 수납 {won(b.paid)}
              </p>
              {can && left > 0 && (
                <>
                  <details>
                    <summary className="cursor-pointer py-2 text-sm font-semibold underline">
                      납부 기록 · 분할 가능
                    </summary>
                    <Form
                      key={left}
                      submit={(f) =>
                        run({
                          type: "dues",
                          billMonth: b.month,
                          member: b.member,
                          date: val(f, "date"),
                          amount: Number(f.get("amount")),
                        })
                      }
                      button="입금 기록"
                    >
                      <Amount label="실제 입금액 (원)" cap={left} initial={left} />
                      <DateField month={month} />
                    </Form>
                  </details>
                  <div className={rows}>
                    <Copy
                      label="개인 안내문 복사"
                      text={
                        "[" +
                        v.name +
                        "] " +
                        who +
                        "님, " +
                        b.month +
                        " 회비 " +
                        won(b.amount) +
                        " 중 남은 금액은 " +
                        won(left) +
                        "입니다. 이미 입금하셨다면 총무에게 알려 주세요."
                      }
                    />
                    {!b.paid && b.month === month && (
                      <button
                        className={ghost}
                        onClick={() => {
                          const reason = prompt("청구 취소 사유를 적어 주세요.");
                          if (reason) void run({ type: "waive", id: b.id, reason });
                        }}
                      >
                        청구 취소
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </Panel>
    </div>
  );
}

export function Ledger({ view: v, lookup, month, run }: Tools) {
  const [adding, setAdding] = useState(false);
  const f = v.finance,
    balance = f.opening + f.income + f.dues - f.expense;
  const movements: [string, number][] = [
    ["지난달 이월", f.opening],
    ["회비 입금", f.dues],
    ["기타 수입", f.income],
    ["공금 지출", f.expense],
  ];
  const totals: [string, number][] = [
    ...movements,
    ["미납 회비", f.outstanding],
    ["이달 말 잔액", balance],
  ];
  const summary = [
    "[" + v.name + "] " + month + " 결산",
    ...totals.map(([k, n]) => k + " " + won(n)),
  ].join("\n");
  const can = v.leader && !v.locked;
  return (
    <div className={duo}>
      <div className="space-y-4">
        <Panel
          title={month + " 결산" + (v.locked ? " · 마감" : "")}
          extra={
            can && (
              <Dialog open={adding} onOpenChange={setAdding}>
                <DialogTrigger className={action}>
                  <Plus size={18} />
                  수입·지출 기록
                </DialogTrigger>
                <DialogContent className="w-[94vw] max-h-[88dvh] overflow-y-auto rounded-2xl">
                  <DialogTitle>공금 거래 기록</DialogTitle>
                  <DialogDescription>
                    {v.name} · {month} 장부에 기록해요. 회비 입금은 회비 탭에서 기록해 주세요.
                  </DialogDescription>
                  <Form
                    button="장부에 기록"
                    submit={async (f) => {
                      const saved = await run({
                        type: "entry",
                        kind: val(f, "kind") === "expense" ? "expense" : "income",
                        date: val(f, "date"),
                        amount: Number(f.get("amount")),
                        label: val(f, "label"),
                      });
                      if (saved) setAdding(false);
                      return saved;
                    }}
                  >
                    <label className="block">
                      구분
                      <select className={field} name="kind">
                        <option value="expense">지출</option>
                        <option value="income">기타 수입</option>
                      </select>
                    </label>
                    <TextField name="label" label="항목" placeholder="예) 정기모임 식비" />
                    <DateField month={month} />
                    <Amount />
                  </Form>
                </DialogContent>
              </Dialog>
            )
          }
        >
          <dl className="space-y-3 tabular-nums">
            {movements.map(([k, n]) => (
              <div key={k} className={rows}>
                <dt>{k}</dt>
                <dd className="font-semibold">{won(n)}</dd>
              </div>
            ))}
            <div className={rows + " border-t pt-3 text-lg font-bold text-primary"}>
              <dt>이달 말 잔액</dt>
              <dd>{won(balance)}</dd>
            </div>
          </dl>
          <p className={note}>
            이월금에 확인된 입금과 수입을 더하고 지출을 뺍니다. 장부를 처음 쓸 때 기존 잔액은 기타
            수입에 ‘시작 잔액’으로 한 번만 입력하세요.
          </p>
          <div className={rows}>
            <Copy text={summary} label="결산 요약 복사" />
            {v.leader && (
              <button
                className={ghost}
                onClick={() =>
                  download(month + "-장부", [
                    [v.name, month],
                    ...totals,
                    [],
                    ["날짜", "종류", "항목", "회원", "금액", "상태", "취소 사유"],
                    ...v.entries.map((e) => [
                      e.date,
                      kind[e.kind],
                      e.label,
                      e.member ? lookup(e.member) : "",
                      e.amount,
                      e.voided ? "취소" : "반영",
                      e.voided ?? "",
                    ]),
                  ])
                }
              >
                월 장부 CSV
              </button>
            )}
          </div>
          {v.leader && (!v.locked || v.lastLock === month) ? (
            <button
              className={ghost}
              onClick={() => {
                if (
                  confirm(
                    v.locked
                      ? "이달 마감을 해제할까요?"
                      : "이달과 이전 달의 회비, 공금, 정산 기록을 잠글까요?",
                  )
                )
                  void run({ type: "lock", locked: !v.locked });
              }}
            >
              {v.locked ? "마감 해제" : "이달 마감"}
            </button>
          ) : (
            v.lastLock && <p className={note}>마지막 마감 월 · {v.lastLock}</p>
          )}
        </Panel>
      </div>
      <Panel
        title={v.leader ? "거래 내역" : "내 납부 기록"}
        extra={<span className="font-semibold text-muted-foreground">{v.entries.length}건</span>}
      >
        {!v.entries.length && <p className={note}>기록이 없어요.</p>}
        <ul className="divide-y">
          {v.entries.map((e) => (
            <li className="flex flex-wrap items-center gap-2 py-3" key={e.id}>
              <div className="min-w-0 flex-1 basis-28">
                <strong>
                  {e.member ? lookup(e.member) + " · " : ""}
                  {e.label}
                </strong>
                <p className={note}>
                  {e.date} · {kind[e.kind]}
                  {e.voided ? " · 취소됨" + (v.leader ? " (" + e.voided + ")" : "") : ""}
                </p>
              </div>
              <span
                className={
                  "font-bold tabular-nums " +
                  (e.voided
                    ? "line-through text-muted-foreground"
                    : e.kind === "expense"
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-primary")
                }
              >
                {e.kind === "expense" ? "−" : "+"}
                {won(e.amount)}
              </span>
              {can && !e.voided && (
                <button
                  className="min-h-11 rounded-lg px-2 text-sm font-semibold text-muted-foreground hover:bg-secondary"
                  aria-label={e.date + " " + (e.member ? lookup(e.member) : e.label) + " 거래 취소"}
                  onClick={() => {
                    const reason = prompt(
                      "거래 취소 사유를 적어 주세요. 기존 기록은 남고 잔액에서 제외됩니다.",
                    );
                    if (reason) void run({ type: "void", id: e.id, reason });
                  }}
                >
                  취소
                </button>
              )}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export function Splits({ view: v, lookup, run }: Tools) {
  const people = v.people.filter((p) => !p.archived),
    can = v.leader && !v.locked;
  return (
    <div className={duo}>
      <Panel title="개인이 대신 낸 비용">
        <p className={note}>
          식비나 택시비를 먼저 낸 회원을 고르고 실제로 나눌 사람만 체크하세요. 낸 분도 함께 썼다면
          체크해요. 나머지 원 단위는 명부 순서대로 1원씩 나눕니다.
        </p>
        {can && (
          <Form
            button="정산 만들기"
            submit={(f) => {
              const members = ids(f),
                payer = val(f, "payer"),
                amount = Number(f.get("amount")),
                label = val(f, "label");
              if (!members.some((id) => id !== payer)) {
                toast.error("돌려줄 회원을 한 명 이상 선택하세요.");
                return Promise.resolve(false);
              }
              const shares = shareCost(amount, members, payer);
              if (
                !confirm(
                  lookup(payer) +
                    "님이 결제한 " +
                    won(amount) +
                    "을 나눌까요?\n" +
                    shares
                      .map(
                        (p) =>
                          lookup(p.member) +
                          " " +
                          won(p.amount) +
                          (p.member === payer ? " (본인 부담)" : ""),
                      )
                      .join("\n"),
                )
              )
                return Promise.resolve(false);
              return run({ type: "split", payer, amount, members, label });
            }}
          >
            <TextField name="label" label="항목" placeholder="예) 커피와 간식" />
            <label className="block">
              먼저 낸 회원
              <select className={field} name="payer">
                {people.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <Amount label="결제 총액 (원)" />
            <PersonPicker people={people} />
          </Form>
        )}
      </Panel>
      <Panel title="개인 정산 현황">
        {!v.splits.length && <p className={note}>선택한 달에 조회할 정산이 없어요.</p>}
        {v.splits.map((s) => (
          <div className={card} key={s.id}>
            <div className={rows}>
              <strong>{s.label}</strong>
              <b>{won(s.amount)}</b>
            </div>
            <p className={note}>먼저 낸 회원 · {lookup(s.payer)}</p>
            {s.cancelled ? (
              <p className={note}>취소 · {s.cancelled}</p>
            ) : (
              can && (
                <button
                  className={ghost}
                  onClick={() => {
                    const reason = prompt("정산 취소 사유를 적어 주세요.");
                    if (reason) void run({ type: "cancelSplit", id: s.id, reason });
                  }}
                >
                  정산 취소
                </button>
              )
            )}
            {!s.cancelled &&
              s.parts.map((p) => (
                <div className={rows + " border-t pt-2 text-sm"} key={p.member}>
                  <div>
                    {lookup(p.member)} · {won(p.amount)}
                    <p className={note}>
                      {p.member === s.payer ? "본인 부담" : p.settled ? "완료" : "정산 대기"}
                    </p>
                  </div>
                  {can && p.member !== s.payer && p.amount > 0 && (
                    <button
                      className={ghost}
                      onClick={() => void run({ type: "settle", id: s.id, member: p.member })}
                    >
                      {p.settled ? "완료 취소" : "정산 확인"}
                    </button>
                  )}
                </div>
              ))}
          </div>
        ))}
      </Panel>
    </div>
  );
}
