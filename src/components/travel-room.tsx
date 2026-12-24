import { Link, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Copy, MapPin, Wallet, Users, MessagesSquare } from "lucide-react";
import { toast } from "sonner";
import { formatFullDate, formatPrice as won } from "@/lib/format";
import { koreaToday } from "@/lib/reviews";
import {
  str,
  funding,
  splitExpense,
  kst,
  nextStep,
  type GroupTab,
  type MemberAction,
  type MembershipAction,
  type Room,
  type Campaign,
} from "@/lib/group-travel";
import { rememberBookingGroup } from "@/lib/booking-contact";
import { Confirm } from "./group-exit";
import { TripProgress } from "./group-guide";
import { Panel, Metric, field, action, ghost, note } from "./group-ui";

type Props = {
  groupId: string;
  campaign: Campaign;
  room: Room;
  busy: boolean;
  send: (input: MemberAction) => Promise<boolean>;
  change: (input: MembershipAction) => Promise<boolean>;
  tab: GroupTab | undefined;
};
const tabs = [
  [undefined, "일정·예약", MapPin],
  ["chat", "모임 대화", MessagesSquare],
  ["money", "회비·정산", Wallet],
  ["members", "멤버", Users],
] as const;

export function TravelRoom(props: Props) {
  const { groupId, room: r, campaign: c, busy, send, change, tab } = props;
  const { survey, group } = useSearch({ strict: false });
  const here = { survey, group };
  const keys = { groupId, campaignId: c.id };
  const v = r.counts;
  const poll = !c.tourId && c.first > koreaToday();
  const active =
    !!r.date && r.date > koreaToday() && r.status !== "cancelled" && r.status !== "finished";
  const pending = r.members.filter((m) => !m.approved);
  const next = nextStep({ ...r, members: v.members }, c, koreaToday());
  const [copy, setCopy] = useState("");
  async function share() {
    const url = location.origin + "/groups?invite=" + r.invite + "&survey=" + c.id;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("초대 링크를 복사했어요. 모임 대화방에 붙여 넣으세요.");
    } catch {
      setCopy(url);
    }
  }
  return (
    <div className="space-y-4">
      <div
        className={
          "flex-wrap items-center justify-between gap-3 " + (tab ? "hidden md:flex" : "flex")
        }
      >
        <div>
          <p className={note}>{r.preference}</p>
        </div>
        {r.leader && next.step > 0 && (
          <button className={ghost} onClick={share}>
            <Copy size={17} />
            초대 링크 복사
          </button>
        )}
      </div>
      {copy && (
        <input
          readOnly
          className={field}
          value={copy}
          aria-label="초대 링크"
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
      <nav
        aria-label="모임 메뉴"
        className="hidden grid-cols-4 rounded-xl bg-secondary p-1 md:grid"
      >
        {tabs.map(([key, label, Icon]) => (
          <Link
            key={label}
            to="/groups"
            search={{ ...here, tab: key }}
            aria-current={tab === key ? "page" : undefined}
            className={
              "flex min-h-14 items-center justify-center gap-2 rounded-lg font-semibold " +
              (tab === key ? "bg-card text-primary shadow-sm" : "")
            }
          >
            <Icon size={17} aria-hidden="true" />
            {label}
            {key === "members" && pending.length > 0 ? " " + pending.length : ""}
          </Link>
        ))}
      </nav>
      {!tab && (
        <section className="space-y-4">
          <TripProgress step={next.step} />
          <div className="break-keep">
            <h3 className="text-2xl font-extrabold tracking-tight">{next.title}</h3>
            <p className={note + " mt-1 text-base"}>{next.detail}</p>
          </div>
          {next.step === 0 && (
            <button className={action + " min-h-13 w-full text-base md:w-auto"} onClick={share}>
              <Copy size={18} aria-hidden="true" />
              초대 링크 복사
            </button>
          )}
        </section>
      )}
      {r.announcement && (
        <p className="whitespace-pre-wrap break-words rounded-xl bg-navy p-4 text-navy-foreground">
          <b>여행사 안내 </b>
          {r.announcement}
        </p>
      )}
      {r.notice && (
        <p className="whitespace-pre-wrap break-words rounded-xl bg-accent p-4">
          <b>총무 공지 </b>
          {r.notice}
        </p>
      )}
      {!tab && (
        <div className="grid items-start gap-4 md:grid-cols-[1.2fr_1fr]">
          <Panel title={c.title}>
            <p className="font-semibold">
              {r.date ? formatFullDate(r.date) : "출발일 조사 중"} · 1인 {won(c.price)}
            </p>
            {c.first === "2027-01-23" && c.title.includes("군산") && (
              <details className="rounded-xl bg-secondary/60 p-4 text-sm leading-6">
                <summary className="cursor-pointer font-bold">
                  부평·송내 출발 · 점심 별도 · 일정 보기
                </summary>
                <p className="mt-2">
                  06:10 부평 · 06:40 송내 출발 → 07:35, 09:25 휴게소 → 10:40 군산 도착
                </p>
                <p className="mt-2">
                  11:00 근대역사박물관 → 12:00 자유식 → 13:30 초원사진관 → 14:30 근대건축관
                </p>
                <p className="mt-2">
                  15:40 귀가 승차 → 16:40 휴게소·여행여권 확인 → 17:00 다음 여행 투표 → 18:00 휴게소
                </p>
                <p>
                  송내 19:40~20:10 · 부평 20:05~20:40 도착 예상 · 점심 별도 1만~1만 5천 원. 정확한
                  승차 장소와 시간은 판매 상품을 확인하세요.
                </p>
              </details>
            )}
            {poll ? (
              <DatePoll {...props} />
            ) : !c.tourId ? (
              <p>투표를 마쳤습니다. 다음 회차를 기다려 주세요.</p>
            ) : (
              <>
                <p className="rounded-xl bg-accent p-4 font-semibold">
                  {r.status === "cancelled"
                    ? "운행 취소"
                    : r.status === "finished"
                      ? "운행 종료"
                      : r.approved
                        ? "출발 확정"
                        : "버스 인원을 모으고 있어요"}
                </p>
                {active && r.reminder && (!r.mine || r.mine.state === "pending") && (
                  <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
                    총무가 참여 여부 확인을 요청했어요. 함께 가신다면 아래에서 예약과 결제를 마쳐
                    주세요.
                  </p>
                )}
                {r.mine ? (
                  <div className="space-y-3">
                    <p className="font-bold">
                      내 예약 ·{" "}
                      {
                        { paid: "결제 완료", pending: "결제 대기", refunding: "환불 확인 중" }[
                          r.mine.state
                        ]
                      }
                    </p>
                    <p className={note}>
                      {r.mine.number} · {r.mine.pickup} · {won(r.mine.amount)}
                    </p>
                    {r.mine.state === "pending" && active && (
                      <Link
                        className={action + " w-full"}
                        to="/payment/$reservationNumber"
                        params={{ reservationNumber: r.mine.number }}
                        onClick={() => r.mine && rememberBookingGroup(r.mine.number, groupId, c.id)}
                      >
                        내 여행비 결제 {r.mine.expiry && " · " + kst(r.mine.expiry) + "까지"}
                      </Link>
                    )}
                    <p className={note}>못 가게 되면 오른쪽 위 더보기에서 취소할 수 있어요.</p>
                    {r.mine.stamp && (
                      <div className="space-y-2 border-t pt-4">
                        <b>여권에 도장이 생겼어요. 다음에는 어디로 갈까요?</b>
                        <div className="flex gap-2">
                          {(["가평", "공주"] as const).map((city) => (
                            <button
                              key={city}
                              className={r.mine?.city === city ? action : ghost}
                              disabled={busy}
                              aria-pressed={r.mine?.city === city}
                              onClick={() => send({ ...keys, action: "next", city })}
                            >
                              {city}
                            </button>
                          ))}
                        </div>
                        <p className={note}>
                          가평 {v.gapyeong}표 · 공주 {v.gongju}표 · 희망 조사이며 자동 결제되지
                          않아요.
                        </p>
                      </div>
                    )}
                  </div>
                ) : active ? (
                  <Link
                    className={action + " w-full"}
                    to="/tours/$tourId"
                    params={{ tourId: c.tourId }}
                    search={{ party: groupId, round: c.id }}
                  >
                    내 자리 1석 신청하기
                  </Link>
                ) : (
                  <p>지금은 예약 기간이 아니에요.</p>
                )}
              </>
            )}
          </Panel>
          <Panel title={poll ? "우리 모임 응답" : "우리 모임 예약"}>
            {poll ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Metric label={formatFullDate(c.first)}>{v.a + v.both_days}명</Metric>
                  <Metric label={formatFullDate(c.second)}>{v.b + v.both_days}명</Metric>
                </div>
                <p className={note}>
                  가능 인원 {v.a + v.b + v.both_days}명 · 양일 가능 {v.both_days}명 · 전체 응답{" "}
                  {v.responses}명
                </p>
                <p className={note}>
                  부평 {v.bupyeong}명 · 송내 {v.songnae}명 · 함께할 수 있는 분 기준
                </p>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Metric label="결제 완료">{v.paid}명</Metric>
                  <Metric label="결제 대기">{v.pending}명</Metric>
                  <Metric label="모임 보류">{v.held}석</Metric>
                  <Metric label="환불 확인">{v.refunding}명</Metric>
                </div>
                {v.held > 0 && v.hold_until && (
                  <p className="font-semibold text-primary">
                    {kst(v.hold_until)}까지 · 좌석 번호는 미지정
                  </p>
                )}
                {r.leader && active && (
                  <>
                    {v.allowed && !v.hold_until && !r.approved && (
                      <form
                        className="space-y-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void send({
                            ...keys,
                            action: "hold",
                            seats: Number(new FormData(e.currentTarget).get("seats")),
                          });
                        }}
                      >
                        <label className="text-sm font-semibold">
                          미결제 일행을 위해 잠시 잡아둘 자리
                          <select name="seats" className={field}>
                            {Array.from({ length: Math.min(6, r.size) }, (_, i) => (
                              <option value={i + 1} key={i}>
                                {i + 1}석
                              </option>
                            ))}
                          </select>
                        </label>
                        <button className={action} disabled={busy}>
                          최대 24시간 보류
                        </button>
                        <p className={note}>
                          회차당 한 번만 가능해요. 출발일 또는 출발 승인 시 남은 보류석은 해제돼요.
                          신청하면 개인 결제 기한이 따로 적용돼요.
                        </p>
                      </form>
                    )}
                    {v.held > 0 && (
                      <button
                        className={ghost}
                        disabled={busy}
                        onClick={() => {
                          if (confirm("남은 보류석을 놓으면 다시 보류할 수 없어요. 계속할까요?"))
                            void send({ ...keys, action: "release" });
                        }}
                      >
                        남은 보류석 해제
                      </button>
                    )}
                    <button
                      className={ghost}
                      disabled={busy}
                      onClick={() => send({ ...keys, action: "remind" })}
                    >
                      미결제 멤버에게 확인 요청
                    </button>
                    <p className={note}>
                      미결제자의 모임 화면에만 알림을 표시합니다. 문자나 밴드 메시지를 보내지
                      않아요.
                    </p>
                  </>
                )}
                <p className={note}>
                  여행여권 {v.stamps}명 · 다음 여행 가평 {v.gapyeong}표 / 공주 {v.gongju}표
                </p>
              </>
            )}
            {pending.length > 0 && (
              <Link className={ghost} to="/groups" search={{ ...here, tab: "members" }}>
                참여 요청 {pending.length}건 보기
              </Link>
            )}
          </Panel>
        </div>
      )}
      {tab === "chat" && (
        <Panel title="여행별 대화">
          {r.leader && (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send({
                  ...keys,
                  action: "notice",
                  text: str(new FormData(e.currentTarget), "text"),
                });
              }}
            >
              <input
                className={field + " mt-0 flex-1 basis-48"}
                aria-label="총무 공지"
                placeholder="일행의 집결 시각과 장소를 고정하세요"
                defaultValue={r.notice}
                maxLength={300}
                name="text"
              />
              <button disabled={busy} className={ghost}>
                공지 저장
              </button>
            </form>
          )}
          <p className={note}>
            승인된 멤버에게 보이는 최근 50개 글입니다. 연락처와 계좌번호는 쓰지 마세요.
          </p>
          <div className="max-h-96 space-y-2 overflow-y-auto" aria-live="polite">
            {[...r.posts].reverse().map((p) => (
              <div
                key={p.id}
                className={
                  "w-fit max-w-[90%] rounded-2xl p-3 " +
                  (p.mine ? "ml-auto bg-accent" : "bg-secondary")
                }
              >
                <span className={note}>
                  {p.nickname} · {kst(p.sent_at)}
                </span>
                <p className="whitespace-pre-wrap break-words">{p.body}</p>
                {(p.mine || r.leader) && (
                  <Confirm
                    title="이 글을 지울까요?"
                    detail="모든 일행의 화면에서 사라지고 되돌릴 수 없어요."
                    label="글 지우기"
                    className="min-h-8 text-xs text-muted-foreground underline"
                    disabled={busy}
                    run={() => void change({ action: "removePost", groupId, id: p.id })}
                  >
                    삭제
                  </Confirm>
                )}
              </div>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget;
              if (await send({ ...keys, action: "post", text: str(new FormData(f), "text") }))
                f.reset();
            }}
          >
            <input
              required
              maxLength={300}
              className={field + " mt-0 flex-1"}
              aria-label="메시지"
              name="text"
              placeholder="여행에 관한 질문이나 답변"
            />
            <button disabled={busy} className={action}>
              보내기
            </button>
          </form>
        </Panel>
      )}
      {tab === "money" && <GroupLedger {...props} />}
      {tab === "members" && (
        <Panel title="함께하는 사람들">
          {r.members.map((m) => (
            <div key={m.name} className="flex flex-wrap items-center gap-2 border-b pb-2">
              <b className="mr-auto">
                {m.name} {m.me && "· 나"}
              </b>
              {m.approved ? (
                <>
                  참여 중
                  {r.leader && !m.me && m.id && (
                    <Confirm
                      title={`${m.name} 님을 모임에서 내보낼까요?`}
                      detail="이 분의 날짜 답변과 여행 대화가 지워져요. 예약이 남아 있으면 본인이 먼저 취소해야 해요."
                      label="내보내기"
                      className={ghost}
                      disabled={busy}
                      run={() => m.id && void change({ action: "remove", groupId, member: m.id })}
                    >
                      내보내기
                    </Confirm>
                  )}
                </>
              ) : r.leader && m.id ? (
                <>
                  <button
                    disabled={busy}
                    className={action}
                    onClick={() => send({ groupId, action: "accept", member: m.id! })}
                  >
                    승인
                  </button>
                  <button
                    disabled={busy}
                    className={ghost}
                    onClick={() => send({ groupId, action: "reject", member: m.id! })}
                  >
                    거절
                  </button>
                </>
              ) : null}
            </div>
          ))}
          {r.leader && (
            <button
              className={ghost}
              disabled={busy}
              onClick={async () => {
                if (
                  confirm("이전 초대 링크와 대기 요청을 모두 무효화할까요?") &&
                  (await send({ groupId, action: "rotate" }))
                )
                  setCopy("");
              }}
            >
              초대 링크 재발급
            </button>
          )}
        </Panel>
      )}
      {!tab && (
        <nav
          aria-label="모임 메뉴"
          className="divide-y divide-border border-y border-border md:hidden"
        >
          {tabs.map(
            ([key, label, Icon]) =>
              key && (
                <Link
                  key={key}
                  to="/groups"
                  search={{ ...here, tab: key }}
                  className="flex min-h-14 items-center gap-3 font-bold active:bg-secondary"
                >
                  <Icon size={19} className="text-primary" aria-hidden="true" />
                  {label}
                  <span className="ml-auto text-sm font-medium text-muted-foreground">
                    {key === "members" &&
                      (pending.length ? `참여 요청 ${pending.length}건` : `${v.members}명`)}
                  </span>
                  <ChevronRight size={18} className="text-muted-foreground" aria-hidden="true" />
                </Link>
              ),
          )}
        </nav>
      )}
    </div>
  );
}
function DatePoll({ room, campaign, groupId, send, busy }: Props) {
  const [days, set] = useState(room.vote?.days ?? 0),
    [pickup, choose] = useState(room.vote?.pickup ?? "미정");
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {[campaign.first, campaign.second].map((date, i) => {
          const picked = !!(days & (i + 1));
          const day = new Date(date + "T00:00:00Z");
          const part = (options: Intl.DateTimeFormatOptions) =>
            day.toLocaleDateString("ko-KR", { timeZone: "UTC", ...options });
          return (
            <button
              key={date}
              className={
                "rounded-2xl border-2 p-3 text-center text-sm text-muted-foreground " +
                (picked ? "border-primary bg-accent" : "border-border bg-card")
              }
              aria-pressed={picked}
              onClick={() => set(days ^ (i + 1))}
            >
              {part({ weekday: "long" })}
              <b className="block text-xl text-foreground">
                {part({ month: "long", day: "numeric" })}
              </b>
              {(i ? room.counts.b : room.counts.a) + room.counts.both_days}명 가능
            </button>
          );
        })}
      </div>
      <label className="block text-sm font-semibold">
        희망 승차지
        <select
          className={field}
          value={pickup}
          onChange={(e) => choose(e.target.value as typeof pickup)}
        >
          <option>미정</option>
          <option>부평</option>
          <option>송내</option>
        </select>
      </label>
      <button
        className={action + " w-full"}
        disabled={busy || !days}
        onClick={() => send({ groupId, campaignId: campaign.id, action: "vote", days, pickup })}
      >
        {room.vote ? "답 바꾸기" : "이 날짜로 답하기"}
      </button>
      <button
        className={ghost + " w-full"}
        disabled={busy || room.vote?.days === 0}
        onClick={async () => {
          if (await send({ groupId, campaignId: campaign.id, action: "vote", days: 0, pickup }))
            set(0);
        }}
      >
        {room.vote?.days === 0 ? "이번에는 어렵다고 답했어요" : "이번에는 어려워요"}
      </button>
      <p className={note}>예약금 없이 조사합니다. 투표를 수정하면 마지막 응답만 집계돼요.</p>
    </div>
  );
}

function GroupLedger({ room: r, groupId, campaign: c, busy, send }: Props) {
  const [prepared, setPrepared] = useState(String(r.prepared ?? 0)),
    [times, setTimes] = useState(r.installments ?? 1);
  const f = funding(r.size, c.price, Number(prepared), times);
  const keys = { groupId, campaignId: c.id };
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      {r.leader && (
        <Panel title="여행 준비금 · 총무 전용">
          <p className={note}>
            정원 {r.size}명 기준 · 1인 월 회비 {won(r.monthly ?? 0)}. 기존 모임통장 금액을 직접 적는
            장부입니다. 계좌 조회나 송금은 하지 않아요.
          </p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send({
                ...keys,
                action: "fund",
                prepared: Number(prepared),
                installments: times,
              });
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <Metric label="목표">{won(f.target)}</Metric>
              <Metric label="부족한 금액">{won(f.missing)}</Metric>
            </div>
            <label className="block">
              준비금 (원)
              <input
                className={field}
                type="number"
                required
                min={0}
                max={100000000}
                value={prepared}
                onChange={(e) => setPrepared(e.target.value)}
              />
            </label>
            <label className="block">
              남은 납부 횟수
              <select
                className={field}
                value={times}
                onChange={(e) => setTimes(Number(e.target.value))}
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}회
                  </option>
                ))}
              </select>
            </label>
            <p className="rounded-xl bg-accent p-3 font-bold">
              1인당 {won(f.each)}씩 {times}회{" "}
              {f.extra > 0 && " · 마지막에 총 " + won(f.extra) + " 차감"}
            </p>
            <button className={action} disabled={busy}>
              준비금 저장
            </button>
          </form>
          <p className={note}>
            여행사에서 결제한 금액은 별도예요. 이미 개별 결제한 여행비를 다시 걷지 마세요.
          </p>
        </Panel>
      )}
      <Panel title="공동경비 나누기">
        {r.leader && (
          <form
            className="grid grid-cols-2 gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                fd = new FormData(form);
              if (
                await send({
                  ...keys,
                  action: "expense",
                  label: str(fd, "label"),
                  amount: Number(fd.get("amount")),
                  people: Number(fd.get("people")),
                })
              )
                form.reset();
            }}
          >
            <label className="col-span-2">
              내용
              <input
                className={field}
                name="label"
                placeholder="예) 식후 커피"
                maxLength={32}
                required
              />
            </label>
            <label>
              금액 (원)
              <input
                className={field}
                type="number"
                name="amount"
                min={1}
                max={100000000}
                required
              />
            </label>
            <label>
              참여 인원
              <input
                className={field}
                name="people"
                type="number"
                required
                min={1}
                max={100}
                defaultValue={r.size}
              />
            </label>
            <button disabled={busy} className={action + " col-span-2"}>
              경비 추가
            </button>
          </form>
        )}
        {r.expenses.map((e) => {
          const s = splitExpense(e.amount, e.people);
          return (
            <div key={e.id} className="border-t pt-3">
              <b>
                {e.label} · {won(e.amount)}
              </b>
              <p>
                {e.people}명 · 1인 {won(s.each)}
                {s.extra > 0 && " · " + s.extra + "명은 1원씩 추가"}
              </p>
              {r.leader && (
                <button
                  disabled={busy}
                  className="py-2 text-sm underline"
                  onClick={() => {
                    if (confirm("경비 기록을 지울까요?"))
                      void send({ ...keys, action: "removeExpense", id: e.id });
                  }}
                >
                  삭제
                </button>
              )}
            </div>
          );
        })}
        <Metric label="공동경비 합계">{won(r.expenses.reduce((a, e) => a + e.amount, 0))}</Metric>
      </Panel>
    </div>
  );
}
