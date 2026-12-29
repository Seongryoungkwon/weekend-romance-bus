import { formatFullDate } from "@/lib/format";
import { useState } from "react";
import { Gift } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REWARD_CONFIG } from "@/lib/reward-config";
import { listMyRewardCodes, rewardDiscountLabel, type MyRewardCode } from "@/lib/rewards.functions";
import { parseRewardIdentity } from "@/lib/reward-identity";
import { InviteCard } from "@/components/invite-card";
export function RewardLounge({ initialNumber = "" }: { initialNumber?: string }) {
  const fetchRewards = useServerFn(listMyRewardCodes);
  const [phone, setPhone] = useState("");
  const [reservationNumber, setReservationNumber] = useState(initialNumber);
  const [verifiedIdentity, setVerifiedIdentity] = useState<{
    reservationNumber: string;
    phone: string;
  } | null>(null);
  const [rewards, setRewards] = useState<MyRewardCode[] | null>(null);
  const [loadingRewards, setLoadingRewards] = useState(false);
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
    <>
      {" "}
      {/* 재참여 · 초대 할인 코드 조회 */}
      <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg">
            <Gift className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
            보유 할인 코드 · 초대 링크 조회
          </h2>
          <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground tabular-nums">
            재참여 {REWARD_CONFIG.discountPercent}% 할인
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          운행 종료 후 다음 예약에 사용 가능한 {REWARD_CONFIG.discountPercent}% 할인 코드가 자동
          발급됩니다 (발급일 기준 {REWARD_CONFIG.validDays}일 유효).
        </p>

        <form onSubmit={handleRewards} className="mt-4 space-y-3 border-t border-border pt-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div>
              <Label htmlFor="reward-reservation-number">예약번호</Label>
              <Input
                id="reward-reservation-number"
                className="mt-1.5 font-mono uppercase tabular-nums"
                value={reservationNumber}
                disabled={loadingRewards}
                maxLength={30}
                placeholder="NB-K7Q2-M9XA"
                autoCapitalize="characters"
                onChange={(e) => {
                  setReservationNumber(e.target.value.toUpperCase());
                  setRewards(null);
                  setVerifiedIdentity(null);
                }}
              />
            </div>
            <div>
              <Label htmlFor="reward-phone">예약자 연락처</Label>
              <Input
                id="reward-phone"
                className="mt-1.5 tabular-nums"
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
            </div>
            <Button type="submit" disabled={loadingRewards} className="w-full sm:w-auto">
              {loadingRewards ? "확인 중..." : "혜택 조회"}
            </Button>
          </div>
        </form>

        {rewards && rewards.length === 0 && (
          <p className="mt-4 rounded-lg bg-secondary/55 p-4 text-xs text-muted-foreground sm:text-sm">
            이 예약으로 받은 할인 코드가 없습니다. 참여하신 투어가 종료되면 자동 발급되며, 혜택은
            받은 예약의 예약번호로 조회할 수 있어요.
          </p>
        )}

        {rewards && rewards.length > 0 && (
          <ul className="mt-4 space-y-2 tabular-nums">
            {rewards.map((reward) => {
              const done = Boolean(reward.usedAt) || reward.expired;
              return (
                <li
                  key={reward.code}
                  className={`rounded-lg border p-3.5 ${
                    done
                      ? "border-border/60 bg-muted/60 text-muted-foreground"
                      : "border-primary/20 bg-accent/45 text-foreground"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-base font-bold tracking-wider">
                      {reward.code}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        done
                          ? "bg-card text-muted-foreground"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {reward.usedAt
                        ? "사용 완료"
                        : reward.expired
                          ? "기간 만료"
                          : rewardDiscountLabel(reward)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {reward.kind === "invite"
                      ? "지인 초대 리워드 · "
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
          <InviteCard
            key={`${verifiedIdentity.reservationNumber}:${verifiedIdentity.phone}`}
            {...verifiedIdentity}
          />
        </div>
      )}
    </>
  );
}
