import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Stamp } from "lucide-react";
import { type Workspace } from "@/lib/group-travel";
import { koreaToday } from "@/lib/club";
import { toursQuery } from "@/lib/tours";
import { isSampleTour } from "@/lib/sample-tours";
import { recommend } from "@/lib/club-explore";
import { TourCard } from "./tour-card";
import { Panel, field, note } from "./group-ui";
import { RewardLounge } from "./reward-lounge";

export function TripPicker({ members }: { members: number }) {
  const [count, setCount] = useState(String(members));
  const [budget, setBudget] = useState(String(members * 100000));
  const q = useQuery(toursQuery);
  const results = recommend(
    (q.data ?? []).filter((t) => !isSampleTour(t.id)),
    koreaToday(),
    Number(count),
    Number(budget),
  );
  return (
    <Panel title="우리 모임에 맞는 여행">
      <div className="grid grid-cols-2 gap-3 text-sm">
        <label>
          여행 인원
          <input
            className={field}
            type="number"
            min="1"
            max="100"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </label>
        <label>
          전체 예산 (원)
          <input
            className={field}
            min="1"
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </label>
      </div>
      <p className={note}>
        남은 좌석과 기본 요금 기준으로 출발이 가까운 일반 투어부터 보여드려요. 좌석 추가금과 할인은
        예약 시 확인하세요.
      </p>
      {q.isError ? (
        <button onClick={() => void q.refetch()}>여행 다시 불러오기</button>
      ) : q.isPending ? (
        <p>좌석 확인 중…</p>
      ) : !results.length ? (
        <p>조건에 맞는 여행이 없어요. 인원과 예산을 확인해 주세요.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {results.map((t) => (
            <div key={t.id}>
              <p className="mb-2 font-bold text-primary">
                {count}명 예상 {(Number(count) * t.price).toLocaleString("ko-KR")}원
              </p>
              <div>
                <TourCard tour={t} />
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

export function ClubPassport({ stamps }: { stamps: Workspace["stamps"] }) {
  const [region, pick] = useState("");
  const regions = [...new Set(stamps.map((s) => s.region))];
  return (
    <details className="rounded-2xl border p-5">
      <summary className="cursor-pointer font-bold">
        나의 여행 도장 · {stamps.length}회 / {regions.length}지역{" "}
        <span className="text-primary">재참여 혜택</span>
      </summary>
      <p className={note + " my-3"}>
        모임여행에서 본인 결제와 왕복 탑승이 확인되면 도장이 쌓여요. 할인 코드는 도장과 별도로 본인
        예약을 확인한 뒤 조회할 수 있어요.
      </p>
      {regions.length > 0 && (
        <select
          className={field + " mb-3"}
          aria-label="방문 지역"
          value={region}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">전체 지역</option>
          {regions.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {stamps
          .filter((s) => !region || s.region === region)
          .map((s) => (
            <div key={s.id} className="flex items-center gap-4 rounded-xl bg-accent p-4">
              <Stamp className="size-12 shrink-0 -rotate-12 rounded-full border-2 border-current p-2 text-primary" />
              <div>
                <b>
                  {s.region} · {s.date}
                </b>
                <p>{s.title}</p>
              </div>
            </div>
          ))}
      </div>
      <RewardLounge />
    </details>
  );
}
