import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BusFront, CalendarCheck, ChevronRight, Gift, Phone, Ticket, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REWARD_CONFIG } from "@/lib/reward-config";
import { listMyRewardCodes, rewardDiscountLabel, type MyRewardCode } from "@/lib/rewards.functions";
import { parseRewardIdentity } from "@/lib/reward-identity";
import { InviteCard } from "@/components/invite-card";

import { RefundPolicyCard } from "@/components/refund-policy-card";
import { WishlistSection } from "@/components/wishlist-section";
import { formatFullDate } from "@/lib/format";
import { CollapsingTitle } from "@/components/collapsing-title";
import {
  clearRecentReservations,
  loadRecentReservations,
  type RecentReservation,
} from "@/lib/recent-reservations";

export const Route = createFileRoute("/mypage")({
  head: () => ({
    meta: [
      { title: "마이페이지 — 낭만버스" },
      {
        name: "description",
        content: "이 기기에서 예약한 낭만버스 투어 기록과 취소 · 환불 정책, 예약 문의 안내를 확인하세요.",
      },
      { property: "og:title", content: "마이페이지 — 낭만버스" },
      { property: "og:description", content: "최근 예약 기록과 취소 · 환불 정책을 한곳에서 확인해요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyPage,
});

function MyPage() {
  const [recent, setRecent] = useState<RecentReservation[]>([]);
  const fetchRewards = useServerFn(listMyRewardCodes);
  const [phone, setPhone] = useState("");
  const [reservationNumber, setReservationNumber] = useState("");
  const [verifiedIdentity, setVerifiedIdentity] = useState<{ reservationNumber: string; phone: string } | null>(null);
  const [rewards, setRewards] = useState<MyRewardCode[] | null>(null);
  const [loadingRewards, setLoadingRewards] = useState(false);

  useEffect(() => {
    const records = loadRecentReservations();
    setRecent(records);
    setReservationNumber(records[0]?.reservationNumber ?? "");
  }, []);

  async function handleRewards(e: React.FormEvent) {
    e.preventDefault();
    setRewards(null);
    setVerifiedIdentity(null);
    setLoadingRewards(true);
    try {
      const identity = parseRewardIdentity({ reservationNumber, phone });
      const result = await fetchRewards({ data: identity });
      setRewards(result);
      setVerifiedIdentity(identity);
    } catch (error) {
      setRewards(null);
      toast.error(error instanceof Error ? error.message : "혜택을 불러오지 못했어요.");
    } finally {
      setLoadingRewards(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <CollapsingTitle>마이페이지</CollapsingTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        비회원 예약이라 이 기기에 남은 예약 기록만 보여드려요.
      </p>

      <section className="mt-6 rounded-2xl bg-card p-6 shadow-soft">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="truncate text-lg font-bold">최근 예약</h2>
          {recent.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 gap-1.5 text-muted-foreground"
              onClick={() => {
                clearRecentReservations();
                setRecent([]);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              기록 지우기
            </Button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="mt-4 rounded-xl bg-secondary p-5 text-center">
            <p className="text-sm text-muted-foreground">아직 이 기기에서 예약한 기록이 없어요.</p>
            <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
              <Button className="mt-3 gap-2">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                투어 둘러보기
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {recent.map((item) => (
              <li key={item.reservationNumber} className="rounded-xl bg-secondary p-4">
                <Link to="/lookup" className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{item.tourTitle}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.departDate ? `${formatFullDate(item.departDate)} · ` : ""}예약번호 {item.reservationNumber}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
                <Link
                  to="/status"
                  search={{ rnum: item.reservationNumber }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary"
                >
                  <BusFront className="h-3.5 w-3.5" aria-hidden="true" />
                  내 예약 출발상태 확인하기
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link to="/lookup" className="mt-4 block">
          <Button variant="outline" className="w-full gap-2">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            예약번호로 조회 · 취소하기
          </Button>
        </Link>

        <Link to="/status" search={{ rnum: recent[0]?.reservationNumber ?? "" }} className="mt-2 block">
          <Button variant="outline" className="w-full gap-2">
            <BusFront className="h-4 w-4" aria-hidden="true" />
            내 예약 출발상태 확인하기
          </Button>
        </Link>
      </section>

      <WishlistSection />

      <section className="mt-6 rounded-2xl bg-card p-6 shadow-soft">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Gift className="h-5 w-5 text-primary" aria-hidden="true" />
          지난 투어 참여자 혜택
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          투어가 끝나면 다음 예약에 쓸 수 있는 {REWARD_CONFIG.discountPercent}% 할인 코드를 드려요 (발급일로부터{" "}
          {REWARD_CONFIG.validDays}일간 사용 가능).
        </p>

        <form onSubmit={handleRewards} className="mt-4 space-y-2">
          <Label htmlFor="reward-reservation-number">예약번호</Label>
          <Input
            id="reward-reservation-number"
            value={reservationNumber}
            disabled={loadingRewards}
            maxLength={30}
            placeholder="NB로 시작하는 예약번호"
            autoCapitalize="characters"
            onChange={(e) => {
              setReservationNumber(e.target.value.toUpperCase());
              setRewards(null);
              setVerifiedIdentity(null);
            }}
          />
          <Label htmlFor="reward-phone">예약 시 입력한 연락처</Label>
          <div className="flex gap-2">
            <Input
              id="reward-phone"
              value={phone}
              disabled={loadingRewards}
              maxLength={20}
              inputMode="tel"
              placeholder="010-1234-5678"
              onChange={(e) => {
                setPhone(e.target.value);
                setRewards(null);
                setVerifiedIdentity(null);
              }}
            />
            <Button type="submit" variant="outline" disabled={loadingRewards}>
              {loadingRewards ? "확인 중..." : "확인"}
            </Button>
          </div>
        </form>

        {rewards && rewards.length === 0 && (
          <p className="mt-4 rounded-xl bg-secondary p-4 text-sm text-muted-foreground">
            아직 발급된 할인 코드가 없어요. 투어가 끝나면 자동으로 발급돼요.
          </p>
        )}

        {rewards && rewards.length > 0 && (
          <ul className="mt-4 space-y-2">
            {rewards.map((reward) => {
              const done = Boolean(reward.usedAt) || reward.expired;
              return (
                <li
                  key={reward.code}
                  className={`rounded-xl p-4 ${done ? "bg-muted text-muted-foreground" : "bg-secondary"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold tracking-wider">{reward.code}</span>
                    <span className="rounded-full bg-background px-3 py-1 text-xs">
                      {reward.usedAt ? "사용 완료" : reward.expired ? "기간 만료" : rewardDiscountLabel(reward)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs">
                    {reward.kind === "invite"
                      ? "친구 초대 혜택 · "
                      : reward.sourceTourTitle
                        ? `${reward.sourceTourTitle} 참여 · `
                        : ""}
                    {formatFullDate(reward.expiresAt.slice(0, 10))}까지
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {verifiedIdentity && (
        <div className="mt-6">
          <InviteCard key={`${verifiedIdentity.reservationNumber}:${verifiedIdentity.phone}`} {...verifiedIdentity} />
        </div>
      )}


      <section className="mt-6 space-y-4">
        <RefundPolicyCard />
        <div className="rounded-2xl bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">예약 문의</h2>
          <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="h-4 w-4" aria-hidden="true" />
            1544-0000 · 평일 09:00-18:00
          </p>
        </div>
      </section>
    </div>
  );
}
