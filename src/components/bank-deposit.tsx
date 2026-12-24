import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Landmark } from "lucide-react";
import { toast } from "sonner";
import { RefundPolicyCard } from "@/components/refund-policy-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { depositorSchema } from "@/lib/bank-transfer";
import { formatDeadline, formatPrice } from "@/lib/format";
import { reportBankDeposit, type PaymentIntent } from "@/lib/payments.functions";

/** 계좌이체 예약의 입금 안내와 "입금했어요" 알림 */
export function BankDeposit({
  intent,
  bank,
}: {
  intent: PaymentIntent;
  bank: NonNullable<PaymentIntent["bank"]>;
}) {
  const report = useServerFn(reportBankDeposit);
  const queryClient = useQueryClient();
  const [depositor, setDepositor] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(`${bank.bankName} ${bank.accountNumber}`);
      toast.success("계좌번호를 복사했어요.");
    } catch {
      toast.error("복사하지 못했어요. 계좌번호를 길게 눌러 복사해 주세요.");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = depositorSchema.safeParse(depositor);
    if (!name.success) {
      toast.error(name.error.issues[0]?.message ?? "입금자명을 확인해 주세요.");
      return;
    }
    setSending(true);
    try {
      await report({
        data: { reservationNumber: intent.reservationNumber, depositor: name.data },
      });
      await queryClient.invalidateQueries({
        queryKey: ["payment-intent", intent.reservationNumber],
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "입금 알림을 보내지 못했어요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-5 space-y-4">
      <section className="rounded-xl border border-border bg-card p-5 shadow-soft">
        <h2 className="flex items-center gap-1.5 text-base font-bold">
          <Landmark className="h-4 w-4 text-primary" aria-hidden="true" />
          입금 계좌
        </h2>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-secondary/60 p-4">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{bank.bankName}</p>
            <p className="text-lg font-bold break-all tabular-nums select-all">
              {bank.accountNumber}
            </p>
            <p className="text-sm">예금주 {bank.accountHolder}</p>
          </div>
          <Button type="button" variant="outline" className="shrink-0" onClick={copyAccount}>
            <Copy className="h-4 w-4" aria-hidden="true" /> 복사
          </Button>
        </div>
        <dl className="mt-3 space-y-1.5 text-sm tabular-nums">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">보낼 금액</dt>
            <dd className="font-bold">{formatPrice(intent.amount)}</dd>
          </div>
          {intent.holdExpiresAt && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{bank.reported ? "좌석 보관" : "입금 기한"}</dt>
              <dd className="font-bold">{formatDeadline(intent.holdExpiresAt)}까지</dd>
            </div>
          )}
        </dl>
      </section>

      {bank.reported ? (
        <section
          role="status"
          className="rounded-xl border border-primary/25 bg-accent/60 p-5 text-sm"
        >
          <p className="text-base font-bold">입금 확인을 기다리고 있어요</p>
          <p className="mt-1.5 leading-relaxed text-muted-foreground">
            통장에서 입금을 확인하면 예약이 확정됩니다. 확정 여부는 예약번호와 연락처로 예약
            조회에서 볼 수 있어요.
          </p>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <Label htmlFor="depositor">입금자명</Label>
            <Input
              id="depositor"
              className="mt-1.5 h-11"
              value={depositor}
              maxLength={30}
              autoComplete="name"
              placeholder="통장에 찍히는 이름"
              onChange={(e) => setDepositor(e.target.value)}
            />
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              금액이 다르거나 기한이 지나면 예약이 확정되지 않을 수 있어요. 기한이 지난 예약은
              자동으로 취소됩니다.
            </p>
          </div>
          <RefundPolicyCard agreed={agreed} onAgreedChange={setAgreed} id="deposit-policy-agree" />
          <Button
            type="submit"
            size="lg"
            className="h-12 w-full text-base font-bold"
            disabled={sending || !agreed || !depositor.trim()}
          >
            {sending ? "알리는 중..." : "입금했어요"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            계좌로 보낸 뒤에 눌러 주세요. 확인하는 동안 좌석을 보관합니다.
          </p>
        </form>
      )}
    </div>
  );
}
