import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { koreaToday } from "@/lib/reviews";
import { getGroupConsole, manageGroupCampaign } from "@/lib/group-travel.functions";
import {
  surveyMessage,
  str,
  adminInput,
  channels,
  forecast,
  kst,
  tally,
  type AdminAction,
  type Channel,
  type Ops,
  type OpsCampaign,
} from "@/lib/group-travel";
import { formatFullDate, formatPrice as won } from "@/lib/format";
import { Panel, Metric, FromChannel, action, ghost, field, note } from "./group-ui";

type Send = (v: AdminAction) => Promise<boolean>;
export function AdminGroups() {
  const read = useServerFn(getGroupConsole),
    write = useServerFn(manageGroupCampaign);
  const [campaignId, choose] = useState<string | null>(null);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["group-ops", campaignId],
    queryFn: () => read({ data: { campaignId } }),
    retry: false,
    refetchInterval: 20000,
    gcTime: 0,
  });
  const current = q.data?.campaigns.find((c) => c.id === campaignId);
  useEffect(() => {
    if (!campaignId && q.data?.campaigns[0]) choose(q.data.campaigns[0].id);
  }, [campaignId, q.data]);
  const m = useMutation({
    mutationFn: (input: AdminAction) => write({ data: adminInput.parse(input) }),
    onSuccess: async (id) => {
      choose(id);
      await Promise.all(
        ["group-ops", "travel", "tour", "tours", "tour-rounds"].map((key) =>
          qc.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast.success("저장했어요.");
    },
    onError: (e) =>
      toast.error(e instanceof z.ZodError ? "입력 범위를 다시 확인해 주세요." : e.message),
  });
  const send: Send = async (d) => {
    try {
      await m.mutateAsync(d);
      return true;
    } catch {
      return false;
    }
  };
  if (q.isError)
    return (
      <p role="alert">
        모임 데이터를 읽을 수 없어요. 모임 DB 변경 사항 0034·0035의 적용 여부를 확인해 주세요.{" "}
        <button className={ghost} onClick={() => void q.refetch()}>
          다시 시도
        </button>
      </p>
    );
  if (!q.data) return <p role="status">회차와 모객 현황을 불러오는 중…</p>;
  return (
    <fieldset disabled={m.isPending} className="min-w-0 space-y-5">
      <Panel
        title="모임별 모객 관리"
        extra={
          <button className={ghost} onClick={() => void q.refetch()}>
            새로고침
          </button>
        }
      >
        <select
          className={field}
          aria-label="수요조사 선택"
          value={campaignId ?? ""}
          onChange={(e) => choose(e.target.value)}
        >
          {q.data.campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.first_day} · {c.title}
            </option>
          ))}
        </select>
        <details>
          <summary className="cursor-pointer font-semibold">다음 여행 수요조사 추가</summary>
          <form
            className="mt-3 grid gap-2 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form),
                first = str(f, "first"),
                second = str(f, "second");
              if (first >= second) {
                toast.error("두 번째 날짜는 첫날 이후로 입력해 주세요.");
                return;
              }
              if (
                await send({
                  action: "campaign",
                  title: str(f, "title"),
                  first,
                  second,
                  price: Number(f.get("price")),
                })
              )
                form.reset();
            }}
          >
            <label>
              여행 이름
              <input name="title" required maxLength={50} className={field} />
            </label>
            <label>
              제안 요금
              <input
                type="number"
                name="price"
                required
                min={1000}
                max={10000000}
                defaultValue={59000}
                className={field}
              />
            </label>
            <label>
              첫날
              <input type="date" name="first" required className={field} />
            </label>
            <label>
              둘째 날<input type="date" name="second" required className={field} />
            </label>
            <button className={action}>모든 모임에 조사 열기</button>
          </form>
        </details>
      </Panel>
      {current && <RoundConsole key={current.id} data={q.data} c={current} send={send} />}
    </fieldset>
  );
}

function RoundConsole({ data, c, send }: { data: Ops; c: OpsCampaign; send: Send }) {
  const rows = [...data.groups, ...data.offline];
  const t = tally(rows),
    s = data.stats,
    campaignId = c.id;
  const ready =
    s &&
    s.paid >= s.min_departure_count &&
    s.refunding === 0 &&
    s.balance >= 50000 &&
    s.depart_date >= koreaToday() &&
    ["open", "closed"].includes(s.status);
  const forecast24 = forecast(c, 24);
  const surveyOpen = !c.tour_id && c.first_day > koreaToday();
  const message =
    surveyOpen && typeof window !== "undefined" ? surveyMessage(c, window.location.origin) : "";
  const [code, setCode] = useState("");
  const current = data.offline.find((r) => r.code === code);
  const preferred =
    t.preferred === "first" ? c.first_day : t.preferred === "second" ? c.second_day : null;
  return (
    <>
      <Panel
        title={c.title}
        extra={
          <span className="text-sm font-semibold">
            {won(c.price)} · {surveyOpen ? "의향 조사" : "조사 마감"}
          </span>
        }
      >
        {surveyOpen && (
          <details className="rounded-xl border p-3">
            <summary className="cursor-pointer font-semibold">밴드·카페 사전조사 문안</summary>
            <p className={note + " mt-3"}>
              게시 허락을 받은 채널에만 공유하세요. 복사해도 자동 게시되지 않습니다.
            </p>
            <textarea
              className={field + " py-3 text-sm"}
              rows={9}
              readOnly
              aria-label="사전조사 문안"
              value={message}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              className={ghost}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
                  toast.success("조사 문안과 모임 개설 링크를 복사했어요.");
                } catch {
                  toast.error("문안을 눌러 전체 선택한 뒤 직접 복사해 주세요.");
                }
              }}
            >
              조사 문안 복사
            </button>
          </details>
        )}
        <div className="grid gap-2 sm:grid-cols-3">
          <Metric label={formatFullDate(c.first_day)}>
            {t.firstTeams}팀 · {t.first}명
          </Metric>
          <Metric label={formatFullDate(c.second_day)}>
            {t.secondTeams}팀 · {t.second}명
          </Metric>
          <Metric label="양일 중복 제외">{t.unique}명</Metric>
        </div>
        <p className="rounded-xl bg-accent p-3 text-sm font-bold">
          {preferred ? "검토 우선일 " + formatFullDate(preferred) : "추가 조사 필요"} · 4팀 18명
          이상, 동률이면 앞 날짜 우선
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {channels.map((ch) => {
            const survey = tally(rows.filter((v) => v.channel === ch)),
              paid = data.groups
                .filter((v) => v.channel === ch)
                .reduce((acc, v) => acc + v.paid, 0);
            return (
              <Metric key={ch} label={ch + " 응답 의향 / 유료"}>
                {survey.unique} / {paid}명
              </Metric>
            );
          })}
        </div>
        <p className={note}>
          유료는 해당 모임에서 직접 결제한 인원입니다. 일반 예약과 전화 조사 인원을 섞지 않습니다.
          출발 판단은 전체 결제 인원을 사용하세요.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-right text-sm">
            <thead>
              <tr>
                {[
                  "모임",
                  "채널",
                  "첫날",
                  "둘째 날",
                  "양일",
                  "부평 / 송내",
                  "유료",
                  "결제 대기",
                  "환불 중",
                  "보류",
                  "도장",
                  "가평 / 공주",
                  "보류 권한",
                ].map((h) => (
                  <th className="p-2" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.groups.map((g) => (
                <tr key={g.group_id} className="border-t">
                  <td className="p-2 text-left font-bold">
                    {g.name} <small>{g.group_id.slice(0, 6)}</small>
                  </td>
                  {[
                    g.channel,
                    g.a + g.both_days,
                    g.b + g.both_days,
                    g.both_days,
                    g.bupyeong + " / " + g.songnae,
                    g.paid,
                    g.pending,
                    g.refunding,
                    g.held,
                    g.stamps,
                    g.gapyeong + " / " + g.gongju,
                  ].map((value, i) => (
                    <td className="p-2" key={i}>
                      {value}
                    </td>
                  ))}
                  <td>
                    <button
                      className={ghost}
                      disabled={!!c.approved_at || (!g.allowed && !!g.hold_until)}
                      onClick={() => {
                        if (g.held > 0 && !confirm("미사용 보류석도 즉시 반환됩니다. 계속할까요?"))
                          return;
                        void send({
                          action: "allow",
                          groupId: g.group_id,
                          campaignId,
                          enable: !g.allowed,
                        });
                      }}
                    >
                      {g.allowed ? "허용 해제" : g.hold_until ? "사용 완료" : "24시간 허용"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.groups.length && <p className={note}>아직 등록한 모임이 없습니다.</p>}
      </Panel>
      <Panel title="전화·밴드 대리 응답">
        <p className={note}>
          웹에서 투표하지 않은 분만 입력하세요. 같은 팀은 같은 코드로 수정하고 웹 응답으로 바뀌면
          여기서 빼세요. 연락처와 이름은 저장하지 않습니다.
        </p>
        {surveyOpen && (
          <form
            key={code}
            className="grid grid-cols-2 items-end gap-2 sm:grid-cols-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form);
              const key = str(f, "code").toUpperCase();
              if (key !== code && data.offline.some((x) => x.code === key)) {
                toast.error("같은 코드가 있어요. 아래에서 수정을 선택해 주세요.");
                return;
              }
              if (
                await send({
                  action: "offline",
                  code: key,
                  channel: str(f, "channel") as Channel,
                  campaignId,
                  a: Number(f.get("a")),
                  b: Number(f.get("b")),
                  both: Number(f.get("both")),
                })
              ) {
                form.reset();
                setCode("");
              }
            }}
          >
            <label>
              팀 코드
              <input
                name="code"
                required
                pattern="[Gg][0-9]{2,5}"
                placeholder="G01"
                defaultValue={code}
                readOnly={!!code}
                className={field}
              />
            </label>
            {current ? (
              <label>
                처음 알게 된 경로
                <select className={field} name="channel" defaultValue={current.channel}>
                  {channels.map((ch) => (
                    <option key={ch}>{ch}</option>
                  ))}
                </select>
              </label>
            ) : (
              <FromChannel />
            )}
            {[
              ["a", "첫날만", current?.a],
              ["b", "둘째 날만", current?.b],
              ["both", "양일 모두", current?.both_days],
            ].map(([key, label, v]) => (
              <label key={String(key)}>
                {label}
                <input
                  name={String(key)}
                  type="number"
                  min={0}
                  max={999}
                  required
                  defaultValue={v ?? 0}
                  className={field}
                />
              </label>
            ))}
            <button className={action}>{code ? "수정 반영" : "응답 추가"}</button>
            {code && (
              <button type="button" className={ghost} onClick={() => setCode("")}>
                수정 취소
              </button>
            )}
          </form>
        )}
        {data.offline.map((o) => (
          <div key={o.code} className="flex flex-wrap items-center gap-2 border-t pt-2 text-sm">
            <b>
              {o.code} · {o.channel}
            </b>
            <span className="mr-auto">
              첫날만 {o.a} / 둘째 날만 {o.b} / 양일 {o.both_days}
            </span>
            {!c.tour_id && (
              <button className={ghost} onClick={() => setCode(o.code)}>
                수정
              </button>
            )}
            <button
              className={ghost}
              onClick={async () => {
                if (
                  confirm(o.code + "의 응답을 지울까요?") &&
                  (await send({ action: "removeOffline", code: o.code, campaignId }))
                )
                  setCode("");
              }}
            >
              삭제
            </button>
          </div>
        ))}
      </Panel>
      <CostPanel
        key={JSON.stringify([c.bus, c.marketing, c.overhead, c.preparation, c.per_seat, c.fee_bps])}
        c={c}
        send={send}
      />
      {!c.tour_id ? (
        <Panel title="판매 회차 연결">
          <p className={note}>
            기존 상품 관리에서 두 후보 중 하나를 자유석 27석, 최소 24명, 같은 가격으로 등록하세요.
            연결 시 투표가 마감됩니다. 현장과 약관, 보험, 차량 조건을 확인한 뒤 진행하세요.
          </p>
          {!data.tours.length && <p>해당 날짜에 모집 중인 상품이 없어요.</p>}
          {data.tours.map((x) => (
            <div
              key={x.id}
              className="flex flex-wrap items-center justify-between gap-3 border-t py-2"
            >
              <span>
                {x.date} · {x.title} · {won(x.price)} · {x.seats}석 / 최소 {x.minimum}명
              </span>
              <button
                className={action}
                disabled={
                  x.price !== c.price ||
                  x.seats !== 27 ||
                  x.minimum !== 24 ||
                  forecast24.balance < 50000
                }
                onClick={() => {
                  if (
                    confirm(
                      x.date +
                        " " +
                        x.title +
                        "에 연결하면 일정을 다시 바꿀 수 없습니다. 진행할까요?",
                    )
                  )
                    void send({ action: "link", tourId: x.id, campaignId });
                }}
              >
                연결하고 조사 마감
              </button>
            </div>
          ))}
        </Panel>
      ) : (
        s && (
          <Panel
            title={s.depart_date + " 전체 예약·출발 판단"}
            extra={
              <b>
                {s.status === "cancelled" ? "운행 취소" : c.approved_at ? "승인 완료" : "승인 대기"}
              </b>
            }
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Metric label="총 유료 · 목표 26명">{s.paid}명</Metric>
              <Metric label="결제 대기">{s.pending}명</Metric>
              <Metric label="모임 보류">{s.held}석</Metric>
              <Metric label="환불 대기">{s.refunding}석</Metric>
              <Metric label="판매 가능">{s.available}석</Metric>
              <Metric label="실제 첫 탑승">{s.boarded}명</Metric>
              <Metric label="실결제 매출">{won(s.revenue)}</Metric>
              <Metric label="운행 잔액">{won(s.balance)}</Metric>
              <Metric label="준비비 차감 후">{won(s.balance - c.preparation)}</Metric>
            </div>
            <p className={note}>
              유료 24명 이상, 환불 대기 0건, 운행 잔액 5만 원 이상이 필요합니다. 승인 시 남은 모임
              보류석이 풀립니다. 승인 이후 취소로 인원이 줄면 직접 확인하세요.
            </p>
            {c.approved_at && !ready && (
              <p role="alert" className="font-bold text-destructive">
                승인 당시 조건과 달라졌습니다. 배차와 환불을 확인하세요.
              </p>
            )}
            {!c.approved_at && (
              <button
                className={action}
                disabled={!ready}
                onClick={() => {
                  if (confirm("인원, 차량, 현장 운영 조건을 확인하고 출발을 승인할까요?"))
                    void send({ action: "approve", campaignId });
                }}
              >
                출발 승인
              </button>
            )}
            {data.refunds.map((r) => (
              <div key={r.id} className="space-y-2 rounded-xl border p-4">
                <b>
                  {r.number} · {won(r.amount)} · {kst(r.at)}
                </b>
                <p className={note}>
                  처리 중에는 재시도하지 마세요. 5분 이상 지연 시 토스에서 원거래와 환불 금액을
                  대조한 뒤 상태만 반영합니다. 추가 환불 요청은 전송하지 않습니다.
                </p>
                {(["cancelled", "paid"] as const).map((result) => (
                  <button
                    className={ghost}
                    key={result}
                    onClick={() => {
                      if (
                        confirm(
                          result === "paid"
                            ? "PG에서 환불이 실패하고 결제가 유지된 것을 확인했나요?"
                            : "PG에서 표시된 금액대로 환불된 것을 확인했나요?",
                        )
                      )
                        void send({ action: "reconcile", campaignId, reservationId: r.id, result });
                    }}
                  >
                    {result === "paid" ? "결제 유지 확인" : "환불 완료 확인"}
                  </button>
                ))}
              </div>
            ))}
          </Panel>
        )
      )}
      <Panel title="참가자 집결 안내">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send({
              action: "announce",
              campaignId,
              text: str(new FormData(e.currentTarget), "text"),
            });
          }}
          className="space-y-3"
        >
          <p className={note}>이 여행을 보는 모든 모임에 표시됩니다. 개인정보는 넣지 마세요.</p>
          <textarea
            name="text"
            defaultValue={c.announcement}
            className={field}
            maxLength={300}
            placeholder="다음 집결 장소와 시각을 적어 주세요."
          />
          <button className={action}>안내 저장</button>
        </form>
      </Panel>
    </>
  );
}

function CostPanel({ c, send }: { c: OpsCampaign; send: Send }) {
  const [draft, set] = useState(c);
  const fields = {
    bus: "차량 총액",
    marketing: "모객비",
    overhead: "인솔·기타",
    preparation: "최초 준비비",
    per_seat: "1인당 비용",
    fee_bps: "결제비 (300 = 3%)",
  } as const;
  return (
    <Panel title="운행 손익 예상">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void send({
            action: "budget",
            campaignId: c.id,
            bus: draft.bus,
            marketing: draft.marketing,
            overhead: draft.overhead,
            preparation: draft.preparation,
            perSeat: draft.per_seat,
            feeBps: draft.fee_bps,
          });
        }}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(Object.keys(fields) as Array<keyof typeof fields>).map((k) => (
            <label key={k} className="text-sm font-semibold">
              {fields[k]}
              <input
                type="number"
                min={k === "bus" ? 1 : 0}
                max={k === "fee_bps" ? 10000 : k === "per_seat" ? 1000000 : 100000000}
                defaultValue={draft[k]}
                onChange={(e) => set({ ...draft, [k]: Number(e.target.value) })}
                required
                className={field}
              />
            </label>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {[24, 26, 27].map((n) => {
            const f = forecast(draft, n);
            return (
              <Metric label={n + "명 예상 잔액"} key={n}>
                {won(f.balance)}
                <p className={note}>준비비 차감 후 {won(f.afterSetup)}</p>
              </Metric>
            );
          })}
        </div>
        <p className={note}>
          할인 전 계획가 기준이며 세금 정산과 공통비는 별도입니다. 저장한 원가가 실제 승인 판단에
          적용됩니다.
        </p>
        <button className={action}>원가 저장</button>
      </form>
    </Panel>
  );
}
