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
export function InviteCard({
  reservationNumber,
  phone,
}: {
  reservationNumber: string;
  phone: string;
}) {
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
  const shareText = `재미로여행 주말 당일버스투어 같이 가요! 이 링크로 예약하면 ${formatPrice(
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
        await navigator.share({ title: "재미로여행 초대", text: shareText, url });
        return;
      } catch {
        return;
      }
    }
    await handleCopy();
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 text-left shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg">
          <UserPlus className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
          지인 초대 리워드 프로그램
        </h2>
        <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground tabular-nums">
          양쪽 {formatPrice(INVITE_CONFIG.discountWon)}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
        전용 초대 링크로 지인이 예약을 완료하면 추천인과 신규 예약자 모두{" "}
        {formatPrice(INVITE_CONFIG.discountWon)} 할인 코드를 발급받습니다 (발급일 기준{" "}
        {INVITE_CONFIG.validDays}일 유효).
      </p>

      <p className="mt-3.5 break-all rounded-lg border border-border/80 bg-secondary/60 px-3 py-2 font-mono text-xs text-foreground">
        {url}
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button type="button" className="flex-1 gap-1.5" onClick={handleShare}>
          <Share2 className="h-4 w-4" aria-hidden="true" />
          초대 링크 공유하기
        </Button>
        <Button type="button" variant="outline" className="flex-1 gap-1.5" onClick={handleCopy}>
          <Copy className="h-4 w-4" aria-hidden="true" />
          주소 복사
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 text-center tabular-nums">
        <div className="rounded-lg border border-border/70 bg-secondary/45 p-3">
          <p className="text-[11px] font-medium text-muted-foreground">누적 초대 인원</p>
          <p className="mt-0.5 text-base font-bold text-foreground">{summary.invitedCount}명</p>
        </div>
        <div className="rounded-lg border border-border/70 bg-secondary/45 p-3">
          <p className="text-[11px] font-medium text-muted-foreground">발급 리워드 합계</p>
          <p className="mt-0.5 text-base font-bold text-primary">
            {summary.rewardCount}건 · {formatPrice(summary.rewardWon)}
          </p>
        </div>
      </div>
    </section>
  );
}
