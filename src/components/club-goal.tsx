import { savings, won } from "@/lib/club";
import { Panel, field, note, ghost } from "./group-ui";
import { Form, Copy, type Tools } from "./club-ui";

export function SavingsPlan({ view: v, run, month }: Pick<Tools, "view" | "run" | "month">) {
  const { finance: f, goal: g } = v;
  const forecast = g ? savings(g, f.opening + f.income + f.dues - f.expense) : null;
  if (!g && !v.leader) return null;
  return (
    <Panel title="모임 목표와 준비금">
      {g && forecast && (
        <>
          <div>
            <b>
              {g.title} · {won(g.total)}
            </b>
            <progress
              className="my-2 block h-3 w-full accent-primary"
              value={forecast.ready}
              max={g.total}
              aria-label="목표 준비율"
            />
            <p className={note}>
              {month} 잔액 중 {won(g.reserve)}을 남기고 {won(forecast.ready)} 사용 가능
            </p>
          </div>
          <p className="font-semibold">
            부족한 금액 {won(forecast.shortfall)}
            <br />
            {g.people}명 · {g.rounds}회 분할 시 한 사람당 매회 {won(forecast.installment)}
          </p>
          <Copy
            label="계획 복사"
            text={
              "[" +
              v.name +
              "] " +
              g.title +
              " 목표 " +
              won(g.total) +
              " · 부족액 " +
              won(forecast.shortfall) +
              " · " +
              g.people +
              "명이 " +
              g.rounds +
              "회 나눠 준비하면 1인 1회 " +
              won(forecast.installment) +
              "입니다. (원 단위 올림)"
            }
          />
        </>
      )}
      {v.leader && (
        <details key={JSON.stringify(g)}>
          <summary className="cursor-pointer py-2 text-sm font-bold text-primary">
            {g ? "목표 수정" : "여행·행사 준비금 계산하기"}
          </summary>
          <Form
            button="목표 저장"
            submit={(data) =>
              run({
                type: "goal",
                plan: {
                  title: String(data.get("goalTitle")),
                  total: Number(data.get("total")),
                  reserve: Number(data.get("reserve")),
                  people: Number(data.get("people")),
                  rounds: Number(data.get("rounds")),
                },
              })
            }
          >
            <label className="block">
              목표 이름
              <input
                className={field}
                required
                name="goalTitle"
                maxLength={80}
                defaultValue={g?.title ?? ""}
                placeholder="예) 1월 군산 여행"
              />
            </label>
            <label className="block">
              목표 금액 (원)
              <input
                className={field}
                type="number"
                name="total"
                min={1}
                max={100000000}
                required
                defaultValue={g?.total}
                placeholder="354000"
              />
            </label>
            <label className="block">
              통장에 남겨 둘 금액 (원)
              <input
                className={field}
                type="number"
                name="reserve"
                min={0}
                max={100000000}
                required
                defaultValue={g?.reserve ?? 0}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label>
                참여 인원
                <input
                  className={field}
                  type="number"
                  name="people"
                  min={1}
                  max={500}
                  required
                  defaultValue={g?.people ?? v.people.filter((p) => !p.archived).length}
                />
              </label>
              <label>
                나눠 낼 횟수
                <input
                  className={field}
                  type="number"
                  name="rounds"
                  min={1}
                  max={36}
                  required
                  defaultValue={g?.rounds ?? 2}
                />
              </label>
            </div>
            <p className={note}>
              현재 목표 하나를 공유합니다. 월별 잔액으로 예상 부담액을 계산하며, 실제 청구·출금은
              발생하지 않아요.
            </p>
          </Form>
          {g && (
            <button
              className={ghost + " mt-2"}
              onClick={() => {
                if (confirm("공유 목표를 지울까요? 기존 장부는 유지됩니다."))
                  void run({ type: "goal", plan: null });
              }}
            >
              목표 삭제
            </button>
          )}
        </details>
      )}
    </Panel>
  );
}
