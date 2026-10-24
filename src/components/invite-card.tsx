import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Share2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { INVITE_CONFIG } from "@/lib/invite-config";
import { buildInviteUrl } from "@/lib/referral-link";
import { getInviteSummary, type InviteSummary } from "@/lib/referrals.functions";
import { formatPrice } from "@/lib/format";

/** 예약번호와 연락처로 확인된 내 초대 링크 공유 카드 */
export function InviteCard({ reservationNumber, phone }: { reservationNumber: string; phone: string }) {
  const fetchSummary = useServerFn(getInviteSummary);
  const [summary, setSummary] = useState<InviteSummary | null>(null);

  useEffect(() => {
    let alive = true;
    setSummary(null);
    if (!reservationNumber || !phone) return;
    fetchSummary({ data: { reservationNumber, phone } })
      .then((result) => {
        if (alive) setSummary(result);
      })
      .catch(() => {
        if (alive) setSummary(null);
      });
    return () => {
      alive = false;
    };
  }, [reservationNumber, phone, fetchSummary]);

  if (!summary?.code) return null;

  const url = buildInviteUrl(summary.code);
  const shareText = `낭만버스 주말 당일버스투어 같이 가요! 이 링크로 예약하면 ${formatPrice(
    INVITE_CONFIG.discountWon,
  )} 할인 코드를 받아요.`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("초대 링크를 복사했어요.");
    } catch {
      toast.error("링크 복사에 실패했어요. 링크를 직접 선택해 복사해 주세요.");
    }
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "낭만버스 초대", text: shareText, url });
        return;
      } catch {
        return; // 사용자가 공유를 취소한 경우
      }
    }
    await handleCopy();
  }

  return (
    <section className="rounded-2xl bg-card p-6 text-left shadow-soft">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <UserPlus className="h-5 w-5 text-primary" aria-hidden="true" />
        친구 초대하면 둘 다 할인
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        내 초대 링크로 친구가 예약을 완료하면 친구와 나 모두 {formatPrice(INVITE_CONFIG.discountWon)} 할인 코드를 받아요
        (발급일로부터 {INVITE_CONFIG.validDays}일간 사용 가능).
      </p>

      <p className="mt-4 break-all rounded-xl bg-secondary p-3 text-xs text-muted-foreground">{url}</p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button type="button" className="flex-1 gap-2" onClick={handleShare}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          카카오톡 등으로 공유하기
        </Button>
        <Button type="button" variant="outline" className="flex-1 gap-2" onClick={handleCopy}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          링크 복사
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-secondary p-3">
          <p className="text-xs text-muted-foreground">초대한 친구</p>
          <p className="mt-0.5 text-lg font-bold">{summary.invitedCount}명</p>
        </div>
        <div className="rounded-xl bg-secondary p-3">
          <p className="text-xs text-muted-foreground">받은 혜택</p>
          <p className="mt-0.5 text-lg font-bold">
            {summary.rewardCount}건 · {formatPrice(summary.rewardWon)}
          </p>
        </div>
      </div>
    </section>
  );
}
