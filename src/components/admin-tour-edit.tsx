import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatShortDate, formatPrice } from "@/lib/format";
import {
  listToursForEdit,
  saveWalkingInfoByAdmin,
  updateTourByAdmin,
  type AdminEditableTour,
} from "@/lib/admin.functions";
import { WALKING_LEVEL_LABEL, WALKING_LEVELS } from "@/lib/reviews";
import { bookedSeats } from "@/lib/tour-edit";

type Draft = {
  title: string;
  price: string;
  totalSeats: string;
  departDate: string;
  minDepartureCount: string;
};

const selectClass =
  "mt-1.5 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm font-medium shadow-2xs focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20";

function toDraft(t: AdminEditableTour): Draft {
  return {
    title: t.title,
    price: String(t.price),
    totalSeats: String(t.totalSeats),
    departDate: t.departDate,
    minDepartureCount: String(t.minDepartureCount),
  };
}

export function AdminTourEdit() {
  const listFn = useServerFn(listToursForEdit);
  const saveFn = useServerFn(updateTourByAdmin);
  const [tours, setTours] = useState<AdminEditableTour[] | null>(null);
  const [tourId, setTourId] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const tour = tours?.find((t) => t.id === tourId) ?? null;

  async function loadTours() {
    try {
      setTours(await listFn({ data: {} }));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  function pick(id: string) {
    setTourId(id);
    const t = tours?.find((x) => x.id === id);
    setDraft(t ? toDraft(t) : null);
  }

  async function save(status: "open" | "closed") {
    if (!tour || !draft) return;
    setSaving(true);
    try {
      const updated = await saveFn({
        data: {
          tourId: tour.id,
          title: draft.title,
          price: Number(draft.price),
          totalSeats: Number(draft.totalSeats),
          departDate: draft.departDate,
          minDepartureCount: Number(draft.minDepartureCount),
          status,
        },
      });
      setTours((list) => list?.map((t) => (t.id === updated.id ? updated : t)) ?? null);
      setDraft(toDraft(updated));
      toast.success(
        status === tour.status
          ? "저장했어요."
          : status === "closed"
            ? "예약을 마감했어요."
            : "모집을 다시 열었어요.",
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const booked = tour ? bookedSeats(tour.totalSeats, tour.remainingSeats) : 0;
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDraft((d) => (d ? { ...d, [k]: e.target.value } : d));

  return (
    <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Pencil className="h-5 w-5 text-primary" aria-hidden="true" />
            회차 개별 정보 수정 · 모집 조기 마감
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            특정 회차의 가격·정원·출발일 및 모집 상태를 조정합니다.
          </p>
        </div>
        {!tours && (
          <Button variant="outline" size="sm" onClick={loadTours}>
            회차 목록 불러오기
          </Button>
        )}
      </div>

      {tours && (
        <div className="mt-4 space-y-4 tabular-nums">
          <div>
            <Label htmlFor="edit-tour">수정 대상 회차</Label>
            <select
              id="edit-tour"
              className={selectClass}
              value={tourId}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">회차를 선택해 주세요</option>
              {tours.map((t) => (
                <option key={t.id} value={t.id}>
                  {formatShortDate(t.departDate)} · {t.title}{" "}
                  {t.status === "closed" ? "(마감)" : ""}
                </option>
              ))}
            </select>
          </div>

          {tour && draft && (
            <>
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary/45 px-3.5 py-2.5 text-xs">
                <span
                  className={`rounded px-2 py-0.5 font-bold ${
                    tour.status === "open"
                      ? "bg-forest text-forest-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {tour.status === "open" ? "모집 중" : "예약 마감"}
                </span>
                <span className="text-muted-foreground">
                  예약 {booked}석 · 잔여 {tour.remainingSeats}석 / 총 {tour.totalSeats}석 ·{" "}
                  {formatPrice(tour.price)}
                </span>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="edit-title">회차 제목</Label>
                  <Input
                    id="edit-title"
                    className="mt-1.5"
                    value={draft.title}
                    onChange={set("title")}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-date">출발일</Label>
                  <Input
                    id="edit-date"
                    className="mt-1.5"
                    type="date"
                    value={draft.departDate}
                    onChange={set("departDate")}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-price">1인 판매가 (원)</Label>
                  <Input
                    id="edit-price"
                    className="mt-1.5"
                    inputMode="numeric"
                    value={draft.price}
                    onChange={set("price")}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-seats">전체 좌석수</Label>
                  <Input
                    id="edit-seats"
                    className="mt-1.5"
                    inputMode="numeric"
                    value={draft.totalSeats}
                    onChange={set("totalSeats")}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    현재 예약된 {booked}석 미만으로 축소할 수 없습니다.
                  </p>
                </div>
                <div>
                  <Label htmlFor="edit-min">최소 출발 인원</Label>
                  <Input
                    id="edit-min"
                    className="mt-1.5"
                    inputMode="numeric"
                    value={draft.minDepartureCount}
                    onChange={set("minDepartureCount")}
                  />
                </div>
              </div>

              {draft.departDate !== tour.departDate && booked > 0 && (
                <p className="rounded-lg border border-destructive/20 bg-destructive/8 p-3 text-xs font-medium text-destructive">
                  기존 예약자({booked}석)가 존재합니다. 출발일 변경 시 예약자에게 개별 안내가
                  필요합니다.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={saving}
                  onClick={() => save(tour.status === "open" ? "open" : "closed")}
                >
                  변경 사항 저장
                </Button>
                {tour.status === "open" ? (
                  <Button variant="outline" disabled={saving} onClick={() => save("closed")}>
                    즉시 예약 마감 전환
                  </Button>
                ) : (
                  <Button variant="outline" disabled={saving} onClick={() => save("open")}>
                    모집 재오픈
                  </Button>
                )}
              </div>

              <WalkingEditor key={tour.id} tour={tour} />
            </>
          )}
        </div>
      )}
    </section>
  );
}

function WalkingEditor({ tour }: { tour: AdminEditableTour }) {
  const saveFn = useServerFn(saveWalkingInfoByAdmin);
  const [level, setLevel] = useState(tour.walkingLevel ?? "");
  const [distance, setDistance] = useState(tour.walkingDistance ?? "");
  const [note, setNote] = useState(tour.walkingNote ?? "");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await saveFn({
        data: {
          tourId: tour.id,
          walkingLevel: level as "" | "easy" | "moderate" | "active",
          walkingDistance: distance,
          walkingNote: note,
        },
      });
      toast.success("체력 부담 안내를 저장했어요.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border/80 bg-secondary/25 p-4">
      <h3 className="text-sm font-bold">활동량 · 도보 강도 안내 설정</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="walk-level">도보 강도</Label>
          <select
            id="walk-level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className={selectClass}
          >
            <option value="">미표시</option>
            {WALKING_LEVELS.map((l) => (
              <option key={l} value={l}>
                {WALKING_LEVEL_LABEL[l]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="walk-distance">예상 도보 거리</Label>
          <Input
            id="walk-distance"
            className="mt-1.5"
            maxLength={40}
            value={distance}
            onChange={(e) => setDistance(e.target.value)}
            placeholder="약 2.5km"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="walk-note">추가 안내 문구</Label>
          <Input
            id="walk-note"
            className="mt-1.5"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="평지 위주 산책로 · 유모차/휠체어 이동 수월"
          />
        </div>
      </div>
      <Button variant="outline" size="sm" disabled={saving} onClick={save}>
        도보 강도 저장
      </Button>
    </div>
  );
}
