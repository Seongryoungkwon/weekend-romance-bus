import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatShortDate, formatPrice } from "@/lib/format";
import { listToursForEdit, saveWalkingInfoByAdmin, updateTourByAdmin, type AdminEditableTour } from "@/lib/admin.functions";
import { WALKING_LEVEL_LABEL, WALKING_LEVELS } from "@/lib/reviews";
import { bookedSeats } from "@/lib/tour-edit";

type Draft = { title: string; price: string; totalSeats: string; departDate: string; minDepartureCount: string };

function toDraft(t: AdminEditableTour): Draft {
  return {
    title: t.title,
    price: String(t.price),
    totalSeats: String(t.totalSeats),
    departDate: t.departDate,
    minDepartureCount: String(t.minDepartureCount),
  };
}

export function AdminTourEdit({ code }: { code: string }) {
  const listFn = useServerFn(listToursForEdit);
  const saveFn = useServerFn(updateTourByAdmin);
  const [tours, setTours] = useState<AdminEditableTour[] | null>(null);
  const [tourId, setTourId] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const tour = tours?.find((t) => t.id === tourId) ?? null;

  async function loadTours() {
    try {
      setTours(await listFn({ data: { code } }));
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
          code,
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
      toast.success(status === tour.status ? "저장했어요." : status === "closed" ? "예약을 마감했어요." : "모집을 다시 열었어요.");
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
    <section className="mt-10 space-y-4">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        <Pencil className="h-5 w-5 text-primary" aria-hidden="true" />
        투어 정보 수정 · 조기 마감
      </h2>
      {!tours ? (
        <Button variant="outline" onClick={loadTours}>투어 목록 불러오기</Button>
      ) : (
        <div className="space-y-4 rounded-2xl bg-card p-5 shadow-soft">
          <div className="space-y-2">
            <Label htmlFor="edit-tour">수정할 회차</Label>
            <select
              id="edit-tour"
              className="h-12 w-full rounded-md border border-input bg-background px-3 text-base"
              value={tourId}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">회차를 선택해 주세요</option>
              {tours.map((t) => (
                <option key={t.id} value={t.id}>
                  {formatShortDate(t.departDate)} · {t.title} {t.status === "closed" ? "(마감)" : ""}
                </option>
              ))}
            </select>
          </div>

          {tour && draft && (
            <>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className={`rounded-full px-3 py-1 font-semibold ${tour.status === "open" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {tour.status === "open" ? "모집 중" : "예약 마감"}
                </span>
                <span className="text-muted-foreground">
                  예약 {booked}석 · 잔여 {tour.remainingSeats}석 / 전체 {tour.totalSeats}석 · {formatPrice(tour.price)}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="edit-title">제목</Label>
                  <Input id="edit-title" value={draft.title} onChange={set("title")} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-date">출발일</Label>
                  <Input id="edit-date" type="date" value={draft.departDate} onChange={set("departDate")} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-price">1인 가격(원)</Label>
                  <Input id="edit-price" inputMode="numeric" value={draft.price} onChange={set("price")} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-seats">전체 좌석수</Label>
                  <Input id="edit-seats" inputMode="numeric" value={draft.totalSeats} onChange={set("totalSeats")} />
                  <p className="text-xs text-muted-foreground">이미 예약된 {booked}석보다 적게 줄일 수 없어요.</p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-min">최소 출발 인원</Label>
                  <Input id="edit-min" inputMode="numeric" value={draft.minDepartureCount} onChange={set("minDepartureCount")} />
                </div>
              </div>
              {draft.departDate !== tour.departDate && booked > 0 && (
                <p className="rounded-xl bg-secondary p-3 text-sm">
                  이미 예약한 분이 {booked}석 있어요. 출발일을 바꾸면 예약자에게 꼭 따로 알려 주세요.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <Button className="h-12" disabled={saving} onClick={() => save(tour.status === "open" ? "open" : "closed")}>
                  변경 내용 저장
                </Button>
                {tour.status === "open" ? (
                  <Button variant="outline" className="h-12" disabled={saving} onClick={() => save("closed")}>
                    지금 예약 마감하기
                  </Button>
                ) : (
                  <Button variant="outline" className="h-12" disabled={saving} onClick={() => save("open")}>
                    모집 다시 열기
                  </Button>
                )}
              </div>

              <WalkingEditor key={tour.id} code={code} tour={tour} />
            </>
          )}
        </div>
      )}
    </section>
  );
}

function WalkingEditor({ code, tour }: { code: string; tour: AdminEditableTour }) {
  const saveFn = useServerFn(saveWalkingInfoByAdmin);
  const [level, setLevel] = useState(tour.walkingLevel ?? "");
  const [distance, setDistance] = useState(tour.walkingDistance ?? "");
  const [note, setNote] = useState(tour.walkingNote ?? "");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await saveFn({
        data: { code, tourId: tour.id, walkingLevel: level as "" | "easy" | "moderate" | "active", walkingDistance: distance, walkingNote: note },
      });
      toast.success("체력 부담 안내를 저장했어요.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl bg-secondary p-4">
      <h3 className="font-bold">체력 부담 안내</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="walk-level">걷기 정도</Label>
          <select id="walk-level" value={level} onChange={(e) => setLevel(e.target.value)}
            className="h-12 w-full rounded-md border border-input bg-background px-3 text-base">
            <option value="">표시 안 함</option>
            {WALKING_LEVELS.map((l) => (
              <option key={l} value={l}>{WALKING_LEVEL_LABEL[l]}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="walk-distance">총 걷는 거리</Label>
          <Input id="walk-distance" maxLength={40} value={distance} onChange={(e) => setDistance(e.target.value)} placeholder="약 2km" />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="walk-note">추가 안내</Label>
          <Input id="walk-note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="계단 없음 · 휠체어 이동 가능 구간 많음" />
        </div>
      </div>
      <Button variant="outline" className="h-12" disabled={saving} onClick={save}>체력 부담 안내 저장</Button>
    </div>
  );
}
