import { useState } from "react";
import { monthGrid } from "@/lib/club-explore";
import { val } from "@/lib/club";
import { toast } from "sonner";
import { action, ghost, field, note, Panel } from "./group-ui";
import { Form, TextField, Copy, DateField, rows, duo, card, type Tools } from "./club-ui";

export function Schedule({ view: v, run, month, lookup }: Tools) {
  const [day, choose] = useState("");
  const members = v.people.filter((p) => !p.archived);
  return (
    <div className={duo}>
      {v.manager && (
        <Panel title="일정 등록">
          <Form
            button="일정 등록하기"
            submit={(f) =>
              run({
                type: "event",
                title: val(f, "title"),
                date: val(f, "date"),
                time: val(f, "time"),
                place: val(f, "place"),
                weeks: Number(f.get("weeks")),
              })
            }
          >
            <TextField label="모임 제목" name="title" placeholder="예) 토요일 아침 산책" />
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <DateField month={month} />
              <label className="block">
                시작 시각
                <input required name="time" className={field} type="time" defaultValue="10:00" />
              </label>
            </div>
            <TextField label="모이는 곳" name="place" />
            <label className="block">
              반복
              <select name="weeks" className={field}>
                <option value="1">한 번</option>
                <option value="2">매주 · 2회</option>
                <option value="4">매주 · 4회</option>
                <option value="8">매주 · 8회</option>
              </select>
            </label>
            <p className={note}>월을 바꾸면 다음 달에 이어지는 일정도 볼 수 있어요.</p>
          </Form>
        </Panel>
      )}
      <Panel title={month + " 일정"}>
        {!v.events.length && <p className={note}>이달에 등록된 일정이 없어요.</p>}
        <div className="grid grid-cols-7 text-center text-sm">
          {Array.from("일월화수목금토", (d) => (
            <b key={d}>{d}</b>
          ))}
          {monthGrid(month).map((n, i) => {
            if (!n) return <span key={i} />;
            const date = month + "-" + String(n).padStart(2, "0");
            const events = v.events.filter((e) => e.date === date);
            return (
              <button
                key={i}
                type="button"
                disabled={!events.length}
                aria-label={date + " 일정 " + events.length + "건"}
                aria-pressed={day === date}
                className="min-h-11 rounded-lg font-semibold text-primary disabled:text-muted-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                onClick={() => choose(day === date ? "" : date)}
              >
                {n}
                {events.length > 0 && (
                  <span className="mx-auto block size-1.5 rounded-full bg-current" />
                )}
              </button>
            );
          })}
        </div>
        {day && (
          <button className={ghost} onClick={() => choose("")}>
            이달 전체 보기
          </button>
        )}
        {v.events
          .filter((e) => !day || e.date === day)
          .map((e) => (
            <article key={e.id} className={card}>
              <h3 className="font-bold">
                {e.cancelled ? "[취소] " : ""}
                {e.title}
              </h3>
              <p className="text-sm">
                {e.date} {e.time} · {e.place}
              </p>
              {!e.cancelled && (
                <>
                  <div className="flex flex-wrap gap-1">
                    {(["참석", "미정", "불참"] as const).map((value) => (
                      <button
                        className={e.answers[v.me] === value ? action : ghost}
                        aria-pressed={e.answers[v.me] === value}
                        key={value}
                        onClick={() => void run({ type: "rsvp", id: e.id, value })}
                      >
                        {value} {Object.values(e.answers).filter((r) => r === value).length}
                      </button>
                    ))}
                  </div>
                  <details>
                    <summary className="cursor-pointer py-2 font-semibold">
                      참석 답변과 출석부 · 출석 {e.present.length}명
                    </summary>
                    {members.map((p) => (
                      <div className={rows + " border-b py-2 text-sm"} key={p.id}>
                        <div>
                          {lookup(p.id)} · {e.answers[p.id] ?? (p.offline ? "오프라인" : "미응답")}
                        </div>
                        {v.manager ? (
                          <button
                            className={e.present.includes(p.id) ? action : ghost}
                            aria-pressed={e.present.includes(p.id)}
                            onClick={() => void run({ type: "check", id: e.id, member: p.id })}
                          >
                            {e.present.includes(p.id) ? "출석 취소" : "출석 체크"}
                          </button>
                        ) : (
                          e.present.includes(p.id) && <b>출석</b>
                        )}
                      </div>
                    ))}
                  </details>
                  <div className={rows}>
                    <Copy
                      label="일정 복사"
                      text={
                        "[" +
                        v.name +
                        "] " +
                        e.title +
                        " · " +
                        e.date +
                        " " +
                        e.time +
                        " · " +
                        e.place
                      }
                    />
                    {v.manager && (
                      <button
                        className={ghost}
                        onClick={() => {
                          if (confirm("이 날짜의 일정만 취소할까요?"))
                            void run({ type: "cancel", id: e.id });
                        }}
                      >
                        일정 취소
                      </button>
                    )}
                  </div>
                </>
              )}
            </article>
          ))}
      </Panel>
    </div>
  );
}

export function Messages({ view: v, run, lookup }: Tools) {
  const people = v.people.filter((p) => !p.offline && !p.archived);
  const notices = v.posts.filter((p) => p.notice);
  const chats = v.posts.filter((p) => !p.notice);
  return (
    <div className={duo}>
      <div className="space-y-4">
        <Panel title="공지와 대화">
          <Form
            button="등록하기"
            submit={(f) => run({ type: "post", body: val(f, "body"), notice: f.has("notice") })}
          >
            <textarea
              aria-label="글 내용"
              className={field}
              required
              name="body"
              rows={3}
              maxLength={1200}
              placeholder="함께 나눌 소식을 적으세요. 전화번호와 계좌번호는 쓰지 마세요."
            />
            {v.manager && (
              <label className="flex min-h-10 items-center gap-2">
                <input type="checkbox" className="size-5" name="notice" />
                공지로 등록하고 확인 받기
              </label>
            )}
          </Form>
          <p className={note}>모임 전체에 공유됩니다. 열린 화면은 약 20초마다 새 글을 확인해요.</p>
          {notices.map((p) => (
            <article className="space-y-2 rounded-xl bg-accent p-4" key={p.id}>
              <div className={rows}>
                <b>공지 · {lookup(p.author)}</b>
                <span className={note}>
                  {new Date(p.at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}
                </span>
              </div>
              <p className="whitespace-pre-wrap">{p.body}</p>
              <div className={rows}>
                {p.read.includes(v.me) ? (
                  <span className="text-sm font-bold">확인함</span>
                ) : (
                  <button className={action} onClick={() => void run({ type: "read", id: p.id })}>
                    공지 확인
                  </button>
                )}
                <Copy text={p.body} label="공지 복사" />
                {(p.author === v.me || v.leader) && (
                  <button
                    className={ghost}
                    onClick={() => {
                      if (confirm("이 글을 삭제할까요?"))
                        void run({ type: "removePost", id: p.id });
                    }}
                  >
                    글 삭제
                  </button>
                )}
              </div>
              {v.manager && (
                <details>
                  <summary className="cursor-pointer text-sm">
                    확인 {people.filter((a) => p.read.includes(a.id)).length} / {people.length}명
                  </summary>
                  <p className={note}>
                    미확인 ·{" "}
                    {people
                      .filter((a) => !p.read.includes(a.id))
                      .map((a) => a.name)
                      .join(", ") || "없음"}
                  </p>
                </details>
              )}
            </article>
          ))}
          {chats.map((p) => (
            <article key={p.id} className="border-t pt-3">
              <div className={rows}>
                <b>{lookup(p.author)}</b>
                <span className={note}>
                  {new Date(p.at).toLocaleString("ko-KR", {
                    timeZone: "Asia/Seoul",
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap">{p.body}</p>
              {(p.author === v.me || v.leader) && (
                <button
                  className={ghost}
                  onClick={() => {
                    if (confirm("이 글을 삭제할까요?")) void run({ type: "removePost", id: p.id });
                  }}
                >
                  글 삭제
                </button>
              )}
            </article>
          ))}
        </Panel>
      </div>
      <Panel title="모임 투표">
        {v.manager && (
          <Form
            button="투표 열기"
            submit={(f) => {
              const options = val(f, "options")
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean);
              if (
                options.length < 2 ||
                options.length > 6 ||
                new Set(options).size !== options.length ||
                options.some((o) => o.length > 50)
              ) {
                toast.error("서로 다른 선택지를 2~6개, 각 50자 이내로 넣어 주세요.");
                return Promise.resolve(false);
              }
              return run({ type: "poll", title: val(f, "question"), options });
            }}
          >
            <TextField name="question" label="질문" placeholder="다음 모임은 언제가 좋을까요?" />
            <label className="block">
              선택지 · 한 줄에 하나씩
              <textarea
                className={field}
                name="options"
                required
                rows={3}
                maxLength={310}
                placeholder={"1월 23일 토요일\n1월 30일 토요일"}
              />
            </label>
          </Form>
        )}
        <p className={note}>
          한 사람당 한 표입니다. 마감 전에는 선택을 바꿀 수 있고, 결과는 득표수로 표시돼요.
        </p>
        {v.polls.map((p) => (
          <article key={p.id} className={card}>
            <h3 className="font-semibold">
              {p.closed ? "[마감] " : ""}
              {p.title}
            </h3>
            {p.options.map((option, index) => (
              <button
                key={index}
                className={
                  (index === p.selected ? action : ghost) + " flex w-full justify-between text-left"
                }
                aria-pressed={index === p.selected}
                disabled={p.closed}
                onClick={() => void run({ type: "vote", id: p.id, index })}
              >
                <span>{option}</span>
                <span className="shrink-0">{p.counts[index]}표</span>
              </button>
            ))}
            {v.manager && !p.closed && (
              <button
                className={ghost}
                onClick={() => {
                  if (confirm("지금 투표를 마감할까요?")) void run({ type: "close", id: p.id });
                }}
              >
                투표 마감
              </button>
            )}
          </article>
        ))}
      </Panel>
    </div>
  );
}
