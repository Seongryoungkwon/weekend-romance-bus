import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BellRing,
  Bus,
  CalendarDays,
  Copy,
  Flame,
  Gift,
  MessageCircle,
  MessagesSquare,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatFullDate, formatPhone, formatPrice } from "@/lib/format";
import {
  cancelTourByAdmin,
  listReferralsForAdmin,
  listRewardCodesForAdmin,
  listSocialReservations,
  listTomorrowTours,
  listToursForBoarding,
  listToursForChat,
  listToursForSocial,
  listToursForSpecial,
  listUnderMinimumTours,
  listWaitlistForAdmin,
  saveBoardingPoints,
  updateTourOpenChat,
  updateTourSocial,
  updateTourSpecial,
  type AdminBoardingPoint,
  type AdminReferral,
  type AdminSocialReservation,
  type AdminSocialTour,
  type AdminTourBoarding,
  type AdminTourChat,
  type AdminTourSpecial,
  type AdminWaitlistTour,
  type TomorrowTour,
  type UnderMinimumTour,
} from "@/lib/admin.functions";
import { rewardDiscountLabel, type RewardCode } from "@/lib/rewards.functions";
import { ageGroupLabel, genderLabel } from "@/lib/social";
import { AdminTourCreate } from "@/components/admin-tour-create";
import { AdminRoster } from "@/components/admin-roster";
import { AdminTourEdit } from "@/components/admin-tour-edit";
import { AdminSeatLayout } from "@/components/admin-seat-layout";
import { AdminFunnel } from "@/components/admin-funnel";
import { AdminBusCost } from "@/components/admin-bus-cost";
import { AdminTourContent } from "@/components/admin-tour-content";
import { AdminPhotoField } from "@/components/admin-photo-field";



export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "운영 관리 — 낭만버스" },
      { name: "description", content: "최소출발인원 미달 투어를 확인하고 전액 환불로 투어를 취소합니다." },
      { property: "og:title", content: "운영 관리 — 낭만버스" },
      { property: "og:description", content: "최소출발인원 미달 투어 현황 관리 화면이에요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

type SpecialDraft = { isSpecial: boolean; listPrice: string; limitCount: string; endsAt: string };

function emptyDraft(): SpecialDraft {
  return { isSpecial: false, listPrice: "", limitCount: "", endsAt: "" };
}

/** ISO 시각을 datetime-local 입력값으로 변환 */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toDraft(tour: AdminTourSpecial): SpecialDraft {
  return {
    isSpecial: tour.isSpecial,
    listPrice: tour.listPrice > 0 ? String(tour.listPrice) : "",
    limitCount: tour.limitCount !== null ? String(tour.limitCount) : "",
    endsAt: toLocalInput(tour.endsAt),
  };
}

function AdminPage() {

  const listTours = useServerFn(listUnderMinimumTours);
  const cancelTour = useServerFn(cancelTourByAdmin);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [tours, setTours] = useState<UnderMinimumTour[] | null>(null);
  const listChatTours = useServerFn(listToursForChat);
  const saveChatUrl = useServerFn(updateTourOpenChat);
  const listRewards = useServerFn(listRewardCodesForAdmin);
  const [chatTours, setChatTours] = useState<AdminTourChat[] | null>(null);
  const [chatDraft, setChatDraft] = useState<Record<string, string>>({});
  const [rewards, setRewards] = useState<RewardCode[] | null>(null);
  const listSpecials = useServerFn(listToursForSpecial);
  const saveSpecial = useServerFn(updateTourSpecial);
  const listReferrals = useServerFn(listReferralsForAdmin);
  const [specials, setSpecials] = useState<AdminTourSpecial[] | null>(null);
  const [specialDraft, setSpecialDraft] = useState<Record<string, SpecialDraft>>({});
  const [referrals, setReferrals] = useState<AdminReferral[] | null>(null);
  const listSocialTours = useServerFn(listToursForSocial);
  const saveSocial = useServerFn(updateTourSocial);
  const listSocialRows = useServerFn(listSocialReservations);
  const [socialTours, setSocialTours] = useState<AdminSocialTour[] | null>(null);
  const [socialRows, setSocialRows] = useState<AdminSocialReservation[] | null>(null);
  const listBoardingTours = useServerFn(listToursForBoarding);
  const savePoints = useServerFn(saveBoardingPoints);
  const listTomorrow = useServerFn(listTomorrowTours);
  const listWaitlist = useServerFn(listWaitlistForAdmin);
  const [boardingTours, setBoardingTours] = useState<AdminTourBoarding[] | null>(null);
  const [boardingDraft, setBoardingDraft] = useState<Record<string, AdminBoardingPoint[]>>({});
  const [tomorrow, setTomorrow] = useState<TomorrowTour[] | null>(null);
  const [waitlist, setWaitlist] = useState<AdminWaitlistTour[] | null>(null);
  // 새 투어 등록 직후 해당 투어의 콘텐츠 편집 화면을 바로 엽니다.
  const [contentFocus, setContentFocus] = useState({ title: "", key: 0 });

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    try {
      const trimmed = code.trim();
      const [
        under,
        chats,
        rewardList,
        specialList,
        referralList,
        socialList,
        socialResRows,
        boardingList,
        tomorrowList,
        waitlistList,
      ] = await Promise.all([
        listTours({ data: { code: trimmed } }),
        listChatTours({ data: { code: trimmed } }),
        listRewards({ data: { code: trimmed } }),
        listSpecials({ data: { code: trimmed } }),
        listReferrals({ data: { code: trimmed } }),
        listSocialTours({ data: { code: trimmed } }),
        listSocialRows({ data: { code: trimmed } }),
        listBoardingTours({ data: { code: trimmed } }),
        listTomorrow({ data: { code: trimmed } }),
        listWaitlist({ data: { code: trimmed } }),
      ]);
      setTours(under);
      setChatTours(chats);
      setChatDraft(Object.fromEntries(chats.map((t) => [t.id, t.openChatUrl])));
      setRewards(rewardList as RewardCode[]);
      setSpecials(specialList);
      setSpecialDraft(Object.fromEntries(specialList.map((t) => [t.id, toDraft(t)])));
      setReferrals(referralList);
      setSocialTours(socialList);
      setSocialRows(socialResRows);
      setBoardingTours(boardingList);
      setBoardingDraft(Object.fromEntries(boardingList.map((t) => [t.id, t.points])));
      setTomorrow(tomorrowList);
      setWaitlist(waitlistList);
    } catch (error) {
      setTours(null);
      setChatTours(null);
      setRewards(null);
      setSpecials(null);
      setReferrals(null);
      setSocialTours(null);
      setSocialRows(null);
      setBoardingTours(null);
      setTomorrow(null);
      setWaitlist(null);
      toast.error(error instanceof Error ? error.message : "목록을 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }

  function patchPoints(tourId: string, next: AdminBoardingPoint[]) {
    setBoardingDraft((prev) => ({ ...prev, [tourId]: next }));
  }

  function movePoint(tourId: string, index: number, delta: number) {
    const list = [...(boardingDraft[tourId] ?? [])];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const a = list[index]!;
    const b = list[target]!;
    list[index] = b;
    list[target] = a;
    patchPoints(tourId, list);
  }

  async function handleSavePoints(tourId: string) {
    const list = (boardingDraft[tourId] ?? []).filter((p) => p.place.trim() !== "");
    try {
      await savePoints({
        data: {
          code: code.trim(),
          tourId,
          points: list.map((p) => ({
            place: p.place.trim(),
            address: p.address.trim(),
            departTime: p.departTime.trim(),
            photoUrl: p.photoUrl.trim(),
            findTip: p.findTip.trim(),
          })),
        },
      });
      patchPoints(tourId, list);
      toast.success("승차지점을 저장했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "승차지점을 저장하지 못했어요.");
    }
  }

  async function copyPhones(tour: TomorrowTour) {
    const text = tour.reservations
      .map((r) =>
        r.travelerPhone
          ? `${r.customerName} ${formatPhone(r.phone)} / 탑승자 ${r.travelerName || "이름없음"} ${formatPhone(r.travelerPhone)}`
          : `${r.customerName} ${formatPhone(r.phone)}`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`연락처 ${tour.reservations.length}건을 복사했어요.`);
    } catch {
      toast.error("복사에 실패했어요. 목록을 직접 선택해 복사해 주세요.");
    }
  }

  async function copyWaitlist(tour: AdminWaitlistTour) {
    const text = tour.entries.map((w) => `${w.name || "이름없음"} ${formatPhone(w.phone)}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`대기자 ${tour.entries.length}건을 복사했어요.`);
    } catch {
      toast.error("복사에 실패했어요. 목록을 직접 선택해 복사해 주세요.");
    }
  }


  async function handleToggleSocial(tourId: string, next: boolean) {
    setSocialTours((prev) => (prev ?? []).map((t) => (t.id === tourId ? { ...t, isSocial: next } : t)));
    try {
      await saveSocial({ data: { code: code.trim(), tourId, isSocial: next } });
      const rows = await listSocialRows({ data: { code: code.trim() } });
      setSocialRows(rows);
      toast.success(next ? "소셜/혼행 전용 회차로 설정했어요." : "소셜투어 설정을 해제했어요.");
    } catch (error) {
      setSocialTours((prev) => (prev ?? []).map((t) => (t.id === tourId ? { ...t, isSocial: !next } : t)));
      toast.error(error instanceof Error ? error.message : "설정을 저장하지 못했어요.");
    }
  }


  function patchSpecial(tourId: string, patch: Partial<SpecialDraft>) {
    setSpecialDraft((prev) => ({
      ...prev,
      [tourId]: { ...(prev[tourId] ?? emptyDraft()), ...patch },
    }));
  }

  async function handleSaveSpecial(tourId: string) {
    const draft = specialDraft[tourId] ?? emptyDraft();
    try {
      await saveSpecial({
        data: {
          code: code.trim(),
          tourId,
          isSpecial: draft.isSpecial,
          listPrice: Number(draft.listPrice) || 0,
          limitCount: draft.limitCount.trim() === "" ? null : Number(draft.limitCount),
          endsAt: draft.endsAt,
        },
      });
      toast.success("오픈특가 설정을 저장했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "설정을 저장하지 못했어요.");
    }
  }


  async function handleCancelTour(tourId: string) {
    try {
      const result = await cancelTour({ data: { code: code.trim(), tourId } });
      toast.success(
        `투어를 취소했어요. 예약 ${result.cancelled}건 처리 · 환불 ${formatPrice(result.refunded)}`,
      );
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "투어 취소에 실패했어요.");
    }
  }

  async function handleSaveChat(tourId: string) {
    try {
      await saveChatUrl({
        data: { code: code.trim(), tourId, openChatUrl: (chatDraft[tourId] ?? "").trim() },
      });
      toast.success("오픈채팅 링크를 저장했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "링크 저장에 실패했어요.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">운영 관리</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        예약 인원이 최소출발인원에 미달한 투어를 확인하고, 필요하면 전액 환불로 투어를 취소할 수 있어요.
      </p>

      <form onSubmit={load} className="mt-6 space-y-4 rounded-2xl bg-card p-6 shadow-soft">
        <div>
          <Label htmlFor="admin-code">관리자 접속 코드</Label>
          <Input
            id="admin-code"
            type="password"
            value={code}
            maxLength={100}
            onChange={(e) => setCode(e.target.value)}
            placeholder="접속 코드를 입력해 주세요"
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading || code.trim().length < 4}>
          {loading ? "불러오는 중..." : "운영 현황 불러오기"}
        </Button>
      </form>

      {tours && <AdminRoster code={code} />}
      {tours && <AdminBusCost adminCode={code} />}
      {tours && <AdminTourCreate code={code} onCreated={(title) => setContentFocus((prev) => ({ title, key: prev.key + 1 }))} />}
      {tours && <AdminTourContent code={code} focusTitle={contentFocus.title} focusKey={contentFocus.key} />}
      {tours && <AdminTourEdit code={code} />}
      {tours && <AdminSeatLayout code={code} />}
      {tours && <AdminFunnel code={code} />}

      {tours && (
        <section className="mt-8 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
            최소출발인원 미달 투어 {tours.length}건
          </h2>
          {tours.length === 0 && (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              모든 투어가 최소출발인원을 채웠어요.
            </p>
          )}
          {tours.map((tour) => (
            <article key={tour.id} className="space-y-3 rounded-2xl bg-card p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{tour.title}</h3>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs">{tour.region}</span>
              </div>
              <div className="space-y-1.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {formatFullDate(tour.departDate)}
                </p>
                <p className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {tour.reservedCount}/{tour.minDepartureCount}명 모집됨 · 결제 완료 {tour.paidReservations}명 · 잔여{" "}
                  {tour.remainingSeats}석
                </p>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    최소출발인원 미달로 투어 취소
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>이 투어를 취소할까요?</AlertDialogTitle>
                    <AlertDialogDescription>
                      예약 전체가 취소되고, 결제된 건은 취소 · 환불 정책과 무관하게 전액 환불됩니다.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>돌아가기</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleCancelTour(tour.id)}>
                      투어 취소 · 전액 환불
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </article>
          ))}
        </section>
      )}

      {chatTours && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <MessagesSquare className="h-5 w-5 text-primary" aria-hidden="true" />
            회차별 오픈채팅방 링크
          </h2>
          <p className="text-sm text-muted-foreground">
            링크를 등록하면 예약완료 · 예약조회 화면에 입장 버튼이 보여요. 비우면 노출되지 않아요.
          </p>
          {chatTours.map((tour) => (
            <article key={tour.id} className="space-y-2 rounded-2xl bg-card p-6 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">{tour.title}</h3>
                <span className="text-xs text-muted-foreground">{formatFullDate(tour.departDate)}</span>
              </div>
              <div className="flex gap-2">
                <Input
                  value={chatDraft[tour.id] ?? ""}
                  maxLength={300}
                  placeholder="https://open.kakao.com/o/..."
                  onChange={(e) => setChatDraft((prev) => ({ ...prev, [tour.id]: e.target.value }))}
                />
                <Button variant="outline" onClick={() => handleSaveChat(tour.id)}>
                  저장
                </Button>
              </div>
            </article>
          ))}
        </section>
      )}

      {rewards && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Gift className="h-5 w-5 text-primary" aria-hidden="true" />
            발급된 할인 코드 {rewards.length}건
          </h2>
          {rewards.length === 0 ? (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              아직 발급된 코드가 없어요. 투어 상태가 &quot;종료&quot;가 되면 결제 완료 예약에 자동 발급됩니다.
            </p>
          ) : (
            <ul className="space-y-2">
              {rewards.map((reward) => (
                <li key={reward.code} className="rounded-2xl bg-card p-5 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-bold tracking-wider">{reward.code}</span>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs">
                      {reward.usedAt
                        ? `사용됨 · ${reward.usedReservationNumber ?? ""}`
                        : reward.expired
                          ? "기간 만료"
                          : "미사용"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {reward.customerName || "이름 미등록"}님 · {formatPhone(reward.phone)} · {rewardDiscountLabel(reward)} ·{" "}
                    {reward.kind === "invite" ? "친구 초대" : `${reward.sourceTourTitle} 참여`} ·{" "}
                    {formatFullDate(reward.expiresAt.slice(0, 10))}까지
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {specials && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Flame className="h-5 w-5 text-primary" aria-hidden="true" />
            오픈특가 설정
          </h2>
          <p className="text-sm text-muted-foreground">
            투어별로 특가를 켜고 정가 · 선착순 인원 · 마감일시를 입력해 주세요. 비워둔 항목은 화면에 표시되지 않아요.
          </p>
          {specials.map((tour) => {
            const draft = specialDraft[tour.id] ?? emptyDraft();
            return (
              <article key={tour.id} className="space-y-3 rounded-2xl bg-card p-6 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{tour.title}</h3>
                  <span className="text-xs text-muted-foreground">
                    {formatFullDate(tour.departDate)} · 판매가 {formatPrice(tour.price)}
                  </span>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[hsl(var(--primary))]"
                    checked={draft.isSpecial}
                    onChange={(e) => patchSpecial(tour.id, { isSpecial: e.target.checked })}
                  />
                  오픈특가로 표시
                </label>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor={`list-${tour.id}`}>정가 (할인 전 가격)</Label>
                    <Input
                      id={`list-${tour.id}`}
                      inputMode="numeric"
                      value={draft.listPrice}
                      placeholder="비워두면 표시 안 함"
                      onChange={(e) => patchSpecial(tour.id, { listPrice: e.target.value.replace(/[^0-9]/g, "") })}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`limit-${tour.id}`}>선착순 인원</Label>
                    <Input
                      id={`limit-${tour.id}`}
                      inputMode="numeric"
                      value={draft.limitCount}
                      placeholder="비워두면 표시 안 함"
                      onChange={(e) => patchSpecial(tour.id, { limitCount: e.target.value.replace(/[^0-9]/g, "") })}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`ends-${tour.id}`}>특가 마감일시</Label>
                    <Input
                      id={`ends-${tour.id}`}
                      type="datetime-local"
                      value={draft.endsAt}
                      onChange={(e) => patchSpecial(tour.id, { endsAt: e.target.value })}
                    />
                  </div>
                </div>
                <Button variant="outline" onClick={() => handleSaveSpecial(tour.id)}>
                  저장
                </Button>
              </article>
            );
          })}
        </section>
      )}

      {referrals && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
            친구 초대 현황 {referrals.length}건
          </h2>
          {referrals.length === 0 ? (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              아직 초대 링크로 들어온 예약이 없어요.
            </p>
          ) : (
            <ul className="space-y-2">
              {referrals.map((item) => (
                <li key={item.inviteeReservationNumber} className="rounded-2xl bg-card p-5 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {item.inviteeName || "이름 미등록"}님 · 예약 {item.inviteeReservationNumber}
                    </span>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs">
                      {item.rewardedAt ? "양쪽 코드 발급 완료" : "결제 대기"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    추천인 {item.referrerPhone} · 초대코드 {item.referrerCode} · 신규 {item.inviteePhone}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {socialTours && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
            소셜 · 혼행 전용 회차 설정
          </h2>
          <p className="text-sm text-muted-foreground">
            켜면 예약 폼에서 나이대 · 성별을 익명 집계용으로 추가 질문하고, 상세페이지에는 집계 문구만 표시돼요.
          </p>
          <ul className="space-y-2">
            {socialTours.map((tour) => (
              <li
                key={tour.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-5 shadow-soft"
              >
                <div>
                  <p className="font-bold">{tour.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatFullDate(tour.departDate)} · {tour.status}
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[hsl(var(--primary))]"
                    checked={tour.isSocial}
                    onChange={(e) => handleToggleSocial(tour.id, e.target.checked)}
                  />
                  소셜투어
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      {socialRows && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            소셜투어 예약자 구성 (운영용)
          </h2>
          <p className="text-sm text-muted-foreground">
            이 정보는 관리자 화면에서만 보이며, 공개 페이지에는 개인별로 노출되지 않아요.
          </p>
          {socialRows.length === 0 ? (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              소셜투어 예약이 아직 없어요.
            </p>
          ) : (
            <ul className="space-y-2">
              {socialRows.map((row) => (
                <li key={row.reservationNumber} className="rounded-2xl bg-card p-5 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {row.customerName}님 · {row.headcount}명 · 예약 {row.reservationNumber}
                      <Badge variant={row.marketingConsent ? "secondary" : "outline"} className="ml-2">
                        {row.marketingConsent ? "수신동의" : "수신 미동의"}
                      </Badge>
                    </span>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs">
                      {row.status === "cancelled" ? "취소" : row.paymentStatus === "paid" ? "결제완료" : "미결제"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {row.tourTitle} · 나이대 {ageGroupLabel(row.ageGroup)} · 성별 {genderLabel(row.gender)}
                  </p>
                  {row.travelerPhone && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      탑승자: {row.travelerName || "이름 미입력"} / {row.travelerPhone}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {boardingTours && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Bus className="h-5 w-5 text-primary" aria-hidden="true" />
            투어별 승차지점
          </h2>
          <p className="text-sm text-muted-foreground">
            지점이 1곳이면 단일 출발지 투어, 여러 곳이면 노선을 돌며 태우는 투어로 보여요. 순서는 위아래 버튼으로
            바꿀 수 있어요.
          </p>
          {boardingTours.map((tour) => {
            const list = boardingDraft[tour.id] ?? [];
            return (
              <article key={tour.id} className="space-y-3 rounded-2xl bg-card p-6 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{tour.title}</h3>
                  <span className="text-xs text-muted-foreground">{formatFullDate(tour.departDate)}</span>
                </div>
                {list.length === 0 && (
                  <p className="text-sm text-muted-foreground">등록된 승차지점이 없어요. 아래에서 추가해 주세요.</p>
                )}
                {list.map((point, index) => (
                  <div key={index} className="space-y-2 rounded-xl bg-secondary p-3">
                    <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_6rem]">
                      <Input
                        value={point.place}
                        maxLength={100}
                        placeholder="장소명 (예: 잠실역 6번 출구)"
                        onChange={(e) =>
                          patchPoints(
                            tour.id,
                            list.map((p, i) => (i === index ? { ...p, place: e.target.value } : p)),
                          )
                        }
                      />
                      <Input
                        value={point.address}
                        maxLength={200}
                        placeholder="주소 (지도 검색용)"
                        onChange={(e) =>
                          patchPoints(
                            tour.id,
                            list.map((p, i) => (i === index ? { ...p, address: e.target.value } : p)),
                          )
                        }
                      />
                      <Input
                        value={point.departTime}
                        maxLength={10}
                        placeholder="07:30"
                        onChange={(e) =>
                          patchPoints(
                            tour.id,
                            list.map((p, i) => (i === index ? { ...p, departTime: e.target.value } : p)),
                          )
                        }
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <AdminPhotoField
                        code={code}
                        value={point.photoUrl}
                        label={`${point.place || "승차지점"} 현장 사진`}
                        onChange={(url) =>
                          patchPoints(
                            tour.id,
                            list.map((p, i) => (i === index ? { ...p, photoUrl: url } : p)),
                          )
                        }
                      />
                      <Input
                        value={point.findTip}
                        maxLength={200}
                        placeholder="버스 찾는 법 (예: 6번 출구 나와 편의점 앞)"
                        onChange={(e) =>
                          patchPoints(
                            tour.id,
                            list.map((p, i) => (i === index ? { ...p, findTip: e.target.value } : p)),
                          )
                        }
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="순서 올리기"
                        disabled={index === 0}
                        onClick={() => movePoint(tour.id, index, -1)}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="순서 내리기"
                        disabled={index === list.length - 1}
                        onClick={() => movePoint(tour.id, index, 1)}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="승차지점 삭제"
                        onClick={() => patchPoints(tour.id, list.filter((_, i) => i !== index))}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => patchPoints(tour.id, [...list, { place: "", address: "", departTime: "", photoUrl: "", findTip: "" }])}
                  >
                    승차지점 추가
                  </Button>
                  <Button type="button" onClick={() => handleSavePoints(tour.id)}>
                    저장
                  </Button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {tomorrow && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <MessageCircle className="h-5 w-5 text-primary" aria-hidden="true" />
            내일(D-1) 출발 투어 {tomorrow.length}건
          </h2>
          <p className="text-sm text-muted-foreground">
            출발 1일 전 저녁 7시경 이용안내 문자를 보내야 하는 투어예요. 취소 건은 제외하고, 결제완료 · 미결제 예약을
            모두 보여드려요.
          </p>
          {tomorrow.length === 0 ? (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              내일 출발하는 투어가 없어요.
            </p>
          ) : (
            tomorrow.map((tour) => (
              <article key={tour.id} className="space-y-3 rounded-2xl bg-card p-6 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{tour.title}</h3>
                  <span className="text-xs text-muted-foreground">
                    {formatFullDate(tour.departDate)} · {tour.meetingTime} {tour.meetingPlace}
                  </span>
                </div>
                {tour.reservations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">예약자가 없어요.</p>
                ) : (
                  <>
                    <ul className="space-y-1 text-sm">
                      {tour.reservations.map((r) => (
                        <li key={r.reservationNumber} className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {r.customerName}님 · {r.headcount}명 · {formatPhone(r.phone)}
                            <Badge variant={r.marketingConsent ? "secondary" : "outline"} className="ml-2">
                              {r.marketingConsent ? "수신동의" : "수신 미동의"}
                            </Badge>
                            {r.travelerPhone && (
                              <span className="ml-1.5 rounded-full bg-secondary px-2 py-0.5 text-xs">
                                탑승자: {r.travelerName || "이름 미입력"} / {r.travelerPhone}
                              </span>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {r.boardingPoint} · {r.paymentStatus === "paid" ? "결제완료" : "미결제"}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Button type="button" variant="outline" onClick={() => copyPhones(tour)}>
                      <Copy className="mr-1.5 h-4 w-4" />
                      연락처 한 번에 복사
                    </Button>
                  </>
                )}
              </article>
            ))
          )}
        </section>
      )}

      {waitlist && (
        <section className="mt-10 space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <BellRing className="h-5 w-5 text-destructive" aria-hidden="true" />
            빈자리 알림 대기자 {waitlist.reduce((sum, t) => sum + t.entries.length, 0)}명
          </h2>
          <p className="text-sm text-muted-foreground">
            마감임박 · 마감 투어에서 빈자리 알림을 신청한 분들이에요. 취소 좌석이 생기면 신청 순서대로 연락해 주세요.
          </p>
          {waitlist.length === 0 ? (
            <p className="rounded-2xl bg-card p-6 text-sm text-muted-foreground shadow-soft">
              아직 빈자리 알림 신청이 없어요.
            </p>
          ) : (
            waitlist.map((tour) => (
              <article key={tour.id} className="space-y-3 rounded-2xl bg-card p-6 shadow-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{tour.title}</h3>
                  <span className="text-xs text-muted-foreground">
                    {formatFullDate(tour.departDate)} · 잔여 {tour.remainingSeats}석
                  </span>
                </div>
                <ul className="space-y-1 text-sm">
                  {tour.entries.map((w, i) => (
                    <li key={`${w.phone}-${i}`} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {i + 1}. {w.name || "이름 미입력"} · {formatPhone(w.phone)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatFullDate(w.createdAt.slice(0, 10))} 신청
                      </span>
                    </li>
                  ))}
                </ul>
                <Button type="button" variant="outline" onClick={() => copyWaitlist(tour)}>
                  <Copy className="mr-1.5 h-4 w-4" />
                  연락처 한 번에 복사
                </Button>
              </article>
            ))
          )}
        </section>
      )}
    </div>


  );
}
