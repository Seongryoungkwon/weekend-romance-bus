import { AdminGroups } from "@/components/admin-groups";
import { AdminReservations } from "@/components/admin-reservations";
import { AdminTourCancel } from "@/components/admin-tour-cancel";
import { cancelResultMessage } from "@/lib/tour-cancel";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { AdminGate } from "@/components/admin-gate";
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
  RefreshCw,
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
  staticData: { sitemap: "exclude-subtree" },
  head: () => ({
    meta: [
      { title: "운영 관리 — 재미로여행" },
      {
        name: "description",
        content: "최소출발인원 미달 투어를 확인하고 전액 환불로 투어를 취소합니다.",
      },
      { property: "og:title", content: "운영 관리 — 재미로여행" },
      { property: "og:description", content: "최소출발인원 미달 투어 현황 관리 화면이에요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

type SpecialDraft = { isSpecial: boolean; listPrice: string; limitCount: string; endsAt: string };
type AdminTab = "bookings" | "groups" | "all" | "ops" | "catalog" | "pricing" | "growth";

const ADMIN_TABS: { key: AdminTab; label: string }[] = [
  { key: "all", label: "전체 콘솔" },
  { key: "bookings", label: "예약 · 입금" },
  { key: "groups", label: "모임 · 모객" },
  { key: "ops", label: "운행 · 현장명단" },
  { key: "catalog", label: "상품 · 노선관리" },
  { key: "pricing", label: "좌석 · 원가계산" },
  { key: "growth", label: "특가 · 리워드 · 통계" },
];

function emptyDraft(): SpecialDraft {
  return { isSpecial: false, listPrice: "", limitCount: "", endsAt: "" };
}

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
  return (
    <AdminGate>
      <AdminDashboard />
    </AdminGate>
  );
}

function AdminDashboard() {
  const listTours = useServerFn(listUnderMinimumTours);
  const cancelTour = useServerFn(cancelTourByAdmin);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<AdminTab>("all");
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
  const [contentFocus, setContentFocus] = useState({ title: "", key: 0 });

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    try {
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
        listTours({ data: {} }),
        listChatTours({ data: {} }),
        listRewards({ data: {} }),
        listSpecials({ data: {} }),
        listReferrals({ data: {} }),
        listSocialTours({ data: {} }),
        listSocialRows({ data: {} }),
        listBoardingTours({ data: {} }),
        listTomorrow({ data: {} }),
        listWaitlist({ data: {} }),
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

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const text = tour.entries
      .map((w) => `${w.name || "이름없음"} ${formatPhone(w.phone)}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`대기자 ${tour.entries.length}건을 복사했어요.`);
    } catch {
      toast.error("복사에 실패했어요. 목록을 직접 선택해 복사해 주세요.");
    }
  }

  async function handleToggleSocial(tourId: string, next: boolean) {
    setSocialTours((prev) =>
      (prev ?? []).map((t) => (t.id === tourId ? { ...t, isSocial: next } : t)),
    );
    try {
      await saveSocial({ data: { tourId, isSocial: next } });
      const rows = await listSocialRows({ data: {} });
      setSocialRows(rows);
      toast.success(next ? "소셜/혼행 전용 회차로 설정했어요." : "소셜투어 설정을 해제했어요.");
    } catch (error) {
      setSocialTours((prev) =>
        (prev ?? []).map((t) => (t.id === tourId ? { ...t, isSocial: !next } : t)),
      );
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
      const result = await cancelTour({ data: { tourId } });
      toast[result.failed.length ? "error" : "success"](cancelResultMessage(result));
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "투어 취소에 실패했어요.");
    }
  }

  async function handleSaveChat(tourId: string) {
    try {
      await saveChatUrl({
        data: { tourId, openChatUrl: (chatDraft[tourId] ?? "").trim() },
      });
      toast.success("오픈채팅 링크를 저장했어요.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "링크 저장에 실패했어요.");
    }
  }

  const waitlistTotal = waitlist ? waitlist.reduce((sum, t) => sum + t.entries.length, 0) : 0;
  const showOps = tab === "all" || tab === "ops";
  const showCatalog = tab === "all" || tab === "catalog";
  const showPricing = tab === "all" || tab === "pricing";
  const showGrowth = tab === "all" || tab === "growth";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      {/* 콘솔 상단 타이틀 + 새로고침 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">통합 운영 관리 콘솔</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            운행 현황, 현장 명단, 노선·콘텐츠, 좌석 요금 및 프로모션 지표를 한곳에서 관리합니다.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => load()}
          className="gap-1.5"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          {loading ? "데이터 동기화 중..." : "운영 현황 새로고침"}
        </Button>
      </div>

      {/* 상단 핵심 운영 KPI 요약 보드 */}
      <div className="mt-5 grid grid-cols-2 gap-3 tabular-nums lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
          <p className="text-xs font-semibold text-muted-foreground">내일(D-1) 출발 예정</p>
          <p className="mt-1.5 text-2xl font-bold text-foreground">
            {tomorrow ? `${tomorrow.length}건` : "-"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">전일 안내문자 발송 대상</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
          <p className="text-xs font-semibold text-muted-foreground">최소인원 미달 주의</p>
          <p
            className={`mt-1.5 text-2xl font-bold ${tours && tours.length > 0 ? "text-destructive" : "text-foreground"}`}
          >
            {tours ? `${tours.length}건` : "-"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">운행 여부 판단 · 전액환불</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
          <p className="text-xs font-semibold text-muted-foreground">빈자리 알림 대기자</p>
          <p className="mt-1.5 text-2xl font-bold text-primary">
            {waitlist ? `${waitlistTotal}명` : "-"}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">취소석 발생 시 순차 안내</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
          <p className="text-xs font-semibold text-muted-foreground">발급 리워드 · 초대</p>
          <p className="mt-1.5 text-2xl font-bold text-foreground">
            {rewards ? `${rewards.length}건` : "-"}
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
              / 초대 {referrals ? referrals.length : "-"}건
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">재참여 및 지인 초대 실적</p>
        </div>
      </div>

      {/* 도메인별 빠른 전환 탭 바 */}
      <div
        className="scrollbar-hide mt-5 flex gap-1.5 overflow-x-auto rounded-xl border border-border bg-card p-1.5 shadow-2xs"
        role="tablist"
        aria-label="운영 관리 영역"
      >
        {ADMIN_TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`shrink-0 cursor-pointer rounded-lg px-3.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
              tab === item.key
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {(tab === "all" || tab === "bookings") && <AdminReservations />}
      {tab === "groups" && <AdminGroups />}
      {/* 1. 운행 · 현장명단 영역 */}
      {showOps && (
        <div className="space-y-6">
          {tours && <AdminRoster />}

          {tomorrow && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <MessageCircle className="h-5 w-5 text-primary" aria-hidden="true" />
                  내일(D-1) 출발 투어 안내 대상
                </h2>
                <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground tabular-nums">
                  {tomorrow.length}건
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                출발 전일 19시경 탑승 안내 문자를 발송해야 하는 노선입니다. (취소 제외,
                결제완료·미결제 포함)
              </p>
              {tomorrow.length === 0 ? (
                <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
                  내일 출발 예정인 노선이 없습니다.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {tomorrow.map((tour) => (
                    <article
                      key={tour.id}
                      className="space-y-3 rounded-lg border border-border/80 bg-secondary/30 p-4 tabular-nums"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-foreground">{tour.title}</h3>
                        <span className="text-xs text-muted-foreground">
                          {formatFullDate(tour.departDate)} · {tour.meetingTime} {tour.meetingPlace}
                        </span>
                      </div>
                      {tour.reservations.length === 0 ? (
                        <p className="text-xs text-muted-foreground">등록된 예약자가 없습니다.</p>
                      ) : (
                        <>
                          <ul className="divide-y divide-border/70 rounded-lg border border-border bg-card px-3 text-xs sm:text-sm">
                            {tour.reservations.map((r) => (
                              <li
                                key={r.reservationNumber}
                                className="flex flex-wrap items-center justify-between gap-2 py-2"
                              >
                                <span>
                                  <strong className="font-semibold">{r.customerName}</strong>님 ·{" "}
                                  {r.headcount}명 · {formatPhone(r.phone)}
                                  <Badge
                                    variant={r.marketingConsent ? "secondary" : "outline"}
                                    className="ml-2"
                                  >
                                    {r.marketingConsent ? "수신동의" : "수신 미동의"}
                                  </Badge>
                                  {r.travelerPhone && (
                                    <span className="ml-1.5 rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-accent-foreground">
                                      탑승자: {r.travelerName || "이름 미입력"} / {r.travelerPhone}
                                    </span>
                                  )}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {r.boardingPoint} ·{" "}
                                  <strong
                                    className={
                                      r.paymentStatus === "paid"
                                        ? "text-forest"
                                        : "text-destructive"
                                    }
                                  >
                                    {r.paymentStatus === "paid" ? "결제완료" : "미결제"}
                                  </strong>
                                </span>
                              </li>
                            ))}
                          </ul>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => copyPhones(tour)}
                          >
                            <Copy className="mr-1 h-3.5 w-3.5" />
                            연락처 일괄 복사 ({tour.reservations.length}건)
                          </Button>
                        </>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {tours && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
                  최소출발인원 미달 노선
                </h2>
                <span className="rounded bg-destructive/10 px-2 py-0.5 text-xs font-bold text-destructive tabular-nums">
                  {tours.length}건
                </span>
              </div>
              {tours.length === 0 ? (
                <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
                  현재 모든 예정 노선이 최소출발인원을 충족했습니다.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {tours.map((tour) => (
                    <article
                      key={tour.id}
                      className="flex flex-col justify-between space-y-3 rounded-lg border border-border bg-secondary/30 p-4 tabular-nums"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-foreground sm:text-base">
                            {tour.title}
                          </h3>
                          <span className="shrink-0 rounded bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {tour.region}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                          <p className="flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            {formatFullDate(tour.departDate)}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            결제완료 {tour.reservedCount}/{tour.minDepartureCount}명 · 잔여{" "}
                            {tour.remainingSeats}석
                          </p>
                        </div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full text-destructive hover:text-destructive"
                          >
                            미달 취소 · 전액 환불 실행
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>해당 회차를 운행 취소하시겠습니까?</AlertDialogTitle>
                            <AlertDialogDescription>
                              모든 예약이 취소되며 결제 완료 건은 취소 수수료 없이 100% 전액 환불
                              처리됩니다. 계좌이체로 낸 예약은 예약 · 입금 탭에서 직접 송금해
                              주세요.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>돌아가기</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleCancelTour(tour.id)}>
                              투어 취소 · 전액 환불 확정
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          <AdminTourCancel />

          {waitlist && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <BellRing className="h-5 w-5 text-primary" aria-hidden="true" />
                  빈자리 알림 대기자 명단
                </h2>
                <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground tabular-nums">
                  총 {waitlistTotal}명
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                취소 좌석 발생 시 접수 일시 순서대로 연락할 수 있습니다.
              </p>
              {waitlist.length === 0 ? (
                <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
                  등록된 빈자리 알림 신청 내역이 없습니다.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {waitlist.map((tour) => (
                    <article
                      key={tour.id}
                      className="space-y-3 rounded-lg border border-border/80 bg-secondary/30 p-4 tabular-nums"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold">{tour.title}</h3>
                        <span className="text-xs text-muted-foreground">
                          {formatFullDate(tour.departDate)} · 잔여 {tour.remainingSeats}석
                        </span>
                      </div>
                      <ul className="divide-y divide-border/70 rounded-lg border border-border bg-card px-3 text-xs sm:text-sm">
                        {tour.entries.map((w, i) => (
                          <li
                            key={`${w.phone}-${i}`}
                            className="flex flex-wrap items-center justify-between gap-2 py-2"
                          >
                            <span>
                              {i + 1}. <strong>{w.name || "이름 미입력"}</strong> ·{" "}
                              {formatPhone(w.phone)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatFullDate(w.createdAt.slice(0, 10))} 신청
                            </span>
                          </li>
                        ))}
                      </ul>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyWaitlist(tour)}
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" />
                        대기자 연락처 복사
                      </Button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {chatTours && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <MessagesSquare className="h-5 w-5 text-primary" aria-hidden="true" />
                  회차별 예약자 전용 오픈채팅방 링크
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  결제 완료 예약자에게만 예약완료·조회 화면에서 노출됩니다. 비워두면 표시되지
                  않습니다.
                </p>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {chatTours.map((tour) => (
                  <article
                    key={tour.id}
                    className="space-y-2 rounded-lg border border-border/80 bg-secondary/30 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold">{tour.title}</h3>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatFullDate(tour.departDate)}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={chatDraft[tour.id] ?? ""}
                        maxLength={300}
                        placeholder="https://open.kakao.com/o/..."
                        onChange={(e) =>
                          setChatDraft((prev) => ({ ...prev, [tour.id]: e.target.value }))
                        }
                      />
                      <Button variant="outline" onClick={() => handleSaveChat(tour.id)}>
                        저장
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 2. 상품 · 노선관리 영역 */}
      {showCatalog && (
        <div className="space-y-6">
          {tours && (
            <AdminTourCreate
              onCreated={(title) => {
                if (tab !== "all") setTab("catalog");
                setContentFocus((prev) => ({ title, key: prev.key + 1 }));
              }}
            />
          )}
          {tours && (
            <AdminTourContent focusTitle={contentFocus.title} focusKey={contentFocus.key} />
          )}
          {tours && <AdminTourEdit />}

          {boardingTours && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Bus className="h-5 w-5 text-primary" aria-hidden="true" />
                  투어별 승차지점 · 현장 사진 관리
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  정류장 순서대로 노선이 구성되며 위·아래 버튼으로 정차 순서를 변경할 수 있습니다.
                </p>
              </div>
              <div className="mt-4 space-y-4">
                {boardingTours.map((tour) => {
                  const list = boardingDraft[tour.id] ?? [];
                  return (
                    <article
                      key={tour.id}
                      className="space-y-3 rounded-lg border border-border/80 bg-secondary/25 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold">{tour.title}</h3>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatFullDate(tour.departDate)}
                        </span>
                      </div>
                      {list.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          등록된 승차지점이 없습니다. 아래 버튼으로 추가해 주세요.
                        </p>
                      )}
                      {list.map((point, index) => (
                        <div
                          key={index}
                          className="space-y-2.5 rounded-lg border border-border bg-card p-3.5"
                        >
                          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_6.5rem]">
                            <Input
                              value={point.place}
                              maxLength={100}
                              placeholder="정류장명 (예: 잠실역 4번 출구)"
                              onChange={(e) =>
                                patchPoints(
                                  tour.id,
                                  list.map((p, i) =>
                                    i === index ? { ...p, place: e.target.value } : p,
                                  ),
                                )
                              }
                            />
                            <Input
                              value={point.address}
                              maxLength={200}
                              placeholder="상세 주소 (지도 검색 연동)"
                              onChange={(e) =>
                                patchPoints(
                                  tour.id,
                                  list.map((p, i) =>
                                    i === index ? { ...p, address: e.target.value } : p,
                                  ),
                                )
                              }
                            />
                            <Input
                              value={point.departTime}
                              maxLength={10}
                              placeholder="07:30"
                              className="tabular-nums"
                              onChange={(e) =>
                                patchPoints(
                                  tour.id,
                                  list.map((p, i) =>
                                    i === index ? { ...p, departTime: e.target.value } : p,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <AdminPhotoField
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
                              placeholder="승차 안내 팁 (예: 출구 앞 편의점 정차)"
                              onChange={(e) =>
                                patchPoints(
                                  tour.id,
                                  list.map((p, i) =>
                                    i === index ? { ...p, findTip: e.target.value } : p,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div className="flex gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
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
                              className="h-8 w-8"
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
                              className="h-8 w-8"
                              aria-label="승차지점 삭제"
                              onClick={() =>
                                patchPoints(
                                  tour.id,
                                  list.filter((_, i) => i !== index),
                                )
                              }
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
                          size="sm"
                          onClick={() =>
                            patchPoints(tour.id, [
                              ...list,
                              { place: "", address: "", departTime: "", photoUrl: "", findTip: "" },
                            ])
                          }
                        >
                          승차지점 추가
                        </Button>
                        <Button type="button" size="sm" onClick={() => handleSavePoints(tour.id)}>
                          변경사항 저장
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* 3. 좌석 · 원가계산 영역 */}
      {showPricing && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {tours && <AdminSeatLayout />}
          {tours && <AdminBusCost />}
        </div>
      )}

      {/* 4. 특가 · 리워드 · 통계 영역 */}
      {showGrowth && (
        <div className="space-y-6">
          {tours && <AdminFunnel />}

          {specials && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Flame className="h-5 w-5 text-primary" aria-hidden="true" />
                  노선별 오픈특가 · 타임세일 설정
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  정가·선착순 인원·마감 시각을 입력하면 카드와 상세 화면에 실시간
                  할인율·카운트다운이 표시됩니다.
                </p>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {specials.map((tour) => {
                  const draft = specialDraft[tour.id] ?? emptyDraft();
                  return (
                    <article
                      key={tour.id}
                      className="space-y-3 rounded-lg border border-border/80 bg-secondary/25 p-4 tabular-nums"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold">{tour.title}</h3>
                        <span className="text-xs text-muted-foreground">
                          {formatFullDate(tour.departDate)} · 판매가 {formatPrice(tour.price)}
                        </span>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded accent-primary"
                          checked={draft.isSpecial}
                          onChange={(e) => patchSpecial(tour.id, { isSpecial: e.target.checked })}
                        />
                        오픈특가 배지 활성화
                      </label>
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        <div>
                          <Label htmlFor={`list-${tour.id}`}>정가 (원)</Label>
                          <Input
                            id={`list-${tour.id}`}
                            className="mt-1"
                            inputMode="numeric"
                            value={draft.listPrice}
                            placeholder="미표시"
                            onChange={(e) =>
                              patchSpecial(tour.id, {
                                listPrice: e.target.value.replace(/[^0-9]/g, ""),
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor={`limit-${tour.id}`}>선착순 인원</Label>
                          <Input
                            id={`limit-${tour.id}`}
                            className="mt-1"
                            inputMode="numeric"
                            value={draft.limitCount}
                            placeholder="미표시"
                            onChange={(e) =>
                              patchSpecial(tour.id, {
                                limitCount: e.target.value.replace(/[^0-9]/g, ""),
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label htmlFor={`ends-${tour.id}`}>마감 일시</Label>
                          <Input
                            id={`ends-${tour.id}`}
                            className="mt-1"
                            type="datetime-local"
                            value={draft.endsAt}
                            onChange={(e) => patchSpecial(tour.id, { endsAt: e.target.value })}
                          />
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSaveSpecial(tour.id)}
                      >
                        특가 설정 저장
                      </Button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {socialTours && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
                  소셜 · 혼행 전용 회차 설정
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  활성화 시 상세 화면에 참가자 연령대·성비 익명 집계 카드가 노출됩니다.
                </p>
              </div>
              <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
                {socialTours.map((tour) => (
                  <li
                    key={tour.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/80 bg-secondary/25 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{tour.title}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatFullDate(tour.departDate)} · {tour.status}
                      </p>
                    </div>
                    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded accent-primary"
                        checked={tour.isSocial}
                        onChange={(e) => handleToggleSocial(tour.id, e.target.checked)}
                      />
                      소셜 회차
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {socialRows && (
            <section className="mt-8 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
              <div className="border-b border-border pb-3.5">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Users className="h-5 w-5 text-primary" aria-hidden="true" />
                  소셜 회차 예약자 세부 구성 (관리자 전용)
                </h2>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  개인별 상세 정보는 외부에 절대 노출되지 않으며 내부 운영 확인용으로만 제공됩니다.
                </p>
              </div>
              {socialRows.length === 0 ? (
                <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
                  접수된 소셜 회차 예약이 없습니다.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border rounded-lg border border-border tabular-nums">
                  {socialRows.map((row) => (
                    <li key={row.reservationNumber} className="p-3.5 text-xs sm:text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">
                          {row.customerName}님 · {row.headcount}명 ·{" "}
                          <span className="font-mono">{row.reservationNumber}</span>
                          <Badge
                            variant={row.marketingConsent ? "secondary" : "outline"}
                            className="ml-2"
                          >
                            {row.marketingConsent ? "수신동의" : "수신 미동의"}
                          </Badge>
                        </span>
                        <span className="rounded bg-secondary px-2 py-0.5 text-xs font-semibold">
                          {row.status === "cancelled"
                            ? "취소"
                            : row.paymentStatus === "paid"
                              ? "결제완료"
                              : "미결제"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {row.tourTitle} · 연령대 {ageGroupLabel(row.ageGroup)} · 성별{" "}
                        {genderLabel(row.gender)}
                      </p>
                      {row.travelerPhone && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          탑승자: {row.travelerName || "이름 미입력"} / {row.travelerPhone}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-2">
            {rewards && (
              <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
                  <h2 className="flex items-center gap-2 text-lg font-bold">
                    <Gift className="h-5 w-5 text-primary" aria-hidden="true" />
                    발급 할인 코드 원장
                  </h2>
                  <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground tabular-nums">
                    {rewards.length}건
                  </span>
                </div>
                {rewards.length === 0 ? (
                  <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
                    발급된 할인 코드가 없습니다.
                  </p>
                ) : (
                  <ul className="mt-4 max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border tabular-nums">
                    {rewards.map((reward) => (
                      <li key={reward.code} className="p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold tracking-wider">
                            {reward.code}
                          </span>
                          <span className="rounded bg-secondary px-2 py-0.5 text-xs font-semibold">
                            {reward.usedAt
                              ? `사용됨 · ${reward.usedReservationNumber ?? ""}`
                              : reward.expired
                                ? "기간 만료"
                                : "미사용"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {reward.customerName || "이름 미등록"} · {formatPhone(reward.phone)} ·{" "}
                          {rewardDiscountLabel(reward)} ·{" "}
                          {reward.kind === "invite"
                            ? "친구 초대"
                            : `${reward.sourceTourTitle} 참여`}{" "}
                          · {formatFullDate(reward.expiresAt.slice(0, 10))}까지
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {referrals && (
              <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5">
                  <h2 className="flex items-center gap-2 text-lg font-bold">
                    <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
                    지인 초대 예약 실적
                  </h2>
                  <span className="rounded bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground tabular-nums">
                    {referrals.length}건
                  </span>
                </div>
                {referrals.length === 0 ? (
                  <p className="mt-4 rounded-lg bg-secondary/45 p-4 text-sm text-muted-foreground">
                    초대 링크를 통해 접수된 예약이 없습니다.
                  </p>
                ) : (
                  <ul className="mt-4 max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border tabular-nums">
                    {referrals.map((item) => (
                      <li key={item.inviteeReservationNumber} className="p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold">
                            {item.inviteeName || "이름 미등록"}님 ·{" "}
                            <span className="font-mono">{item.inviteeReservationNumber}</span>
                          </span>
                          <span className="rounded bg-secondary px-2 py-0.5 text-xs font-semibold">
                            {item.rewardedAt ? "양쪽 발급 완료" : "결제 대기"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          추천인 {item.referrerPhone} ({item.referrerCode}) · 신규{" "}
                          {item.inviteePhone}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
