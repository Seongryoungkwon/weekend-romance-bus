import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Clock, ShieldCheck, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { BankDeposit } from "@/components/bank-deposit";
import { RefundPolicyCard } from "@/components/refund-policy-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPaymentIntent } from "@/lib/payments.functions";
import { applyRewardCode } from "@/lib/rewards.functions";
import { REWARD_CONFIG } from "@/lib/reward-config";
import {
  AGREEMENT_VARIANT,
  PAYMENT_CURRENCY,
  PAYMENT_METHOD_VARIANT,
  TOSS_CLIENT_KEY,
} from "@/lib/payments-config";

export const Route = createFileRoute("/payment/$reservationNumber")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "결제하기 — 재미로여행" },
      {
        name: "description",
        content: "예약한 주말 당일버스투어 좌석의 결제를 안전하게 진행하세요.",
      },
      { property: "og:title", content: "결제하기 — 재미로여행" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:description", content: "예약한 투어 좌석의 결제를 안전하게 진행하세요." },
    ],
  }),
  component: PaymentPage,
});

type Widgets = {
  setAmount: (amount: { currency: string; value: number }) => Promise<void>;
  renderPaymentMethods: (options: { selector: string; variantKey?: string }) => Promise<unknown>;
  renderAgreement: (options: { selector: string; variantKey?: string }) => Promise<unknown>;
  requestPayment: (options: {
    orderId: string;
    orderName: string;
    successUrl: string;
    failUrl: string;
  }) => Promise<void>;
};

function useCountdown(target: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!target) {
      setLeft(null);
      return;
    }
    const tick = () =>
      setLeft(Math.max(0, Math.floor((new Date(target).getTime() - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target]);
  return left;
}

function PaymentPage() {
  const { reservationNumber } = Route.useParams();
  const fetchIntent = useServerFn(getPaymentIntent);
  const applyCode = useServerFn(applyRewardCode);
  const queryClient = useQueryClient();
  const [rewardCode, setRewardCode] = useState("");
  const [applying, setApplying] = useState(false);
  const {
    data: intent,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["payment-intent", reservationNumber],
    queryFn: () => fetchIntent({ data: { reservationNumber } }),
    retry: false,
  });

  const widgetsRef = useRef<Widgets | null>(null);
  const [ready, setReady] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [policyAgreed, setPolicyAgreed] = useState(false);
  const bank = intent?.bank ?? null;
  const secondsLeft = useCountdown(bank ? null : (intent?.holdExpiresAt ?? null));

  const payable = intent?.status === "pending" && intent.paymentStatus !== "paid";

  useEffect(() => {
    if (!intent || !payable || intent.bank) return;
    let cancelled = false;

    (async () => {
      try {
        const { loadTossPayments, ANONYMOUS } = await import("@tosspayments/tosspayments-sdk");
        const tossPayments = await loadTossPayments(TOSS_CLIENT_KEY);
        if (cancelled) return;
        const widgets = tossPayments.widgets({ customerKey: ANONYMOUS }) as unknown as Widgets;
        await widgets.setAmount({ currency: PAYMENT_CURRENCY, value: intent.amount });
        await Promise.all([
          widgets.renderPaymentMethods({
            selector: "#toss-payment-methods",
            variantKey: PAYMENT_METHOD_VARIANT,
          }),
          widgets.renderAgreement({ selector: "#toss-agreement", variantKey: AGREEMENT_VARIANT }),
        ]);
        if (cancelled) return;
        widgetsRef.current = widgets;
        setReady(true);
      } catch (e) {
        console.error(e);
        toast.error("결제창을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [intent, payable]);

  async function handleApplyCode() {
    if (!rewardCode.trim()) return;
    setApplying(true);
    try {
      await applyCode({ data: { reservationNumber, code: rewardCode.trim().toUpperCase() } });
      await queryClient.invalidateQueries({ queryKey: ["payment-intent", reservationNumber] });
      setRewardCode("");
      toast.success("할인 코드가 적용되었어요.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "할인 코드를 적용하지 못했어요.");
    } finally {
      setApplying(false);
    }
  }

  async function handlePay() {
    if (!widgetsRef.current || !intent) return;
    setRequesting(true);
    try {
      const origin = window.location.origin;
      await widgetsRef.current.requestPayment({
        orderId: intent.reservationNumber,
        orderName: intent.orderName,
        successUrl: `${origin}/payment/success`,
        failUrl: `${origin}/payment/fail`,
      });
    } catch (e) {
      console.error(e);
      toast.error("결제를 시작하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setRequesting(false);
    }
  }

  if (isLoading) {
    return (
      <p className="py-24 text-center text-sm text-muted-foreground">
        결제 명세를 불러오는 중입니다...
      </p>
    );
  }

  if (error || !intent) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-xl border border-border bg-card p-8 shadow-soft">
          <p className="font-bold text-foreground">결제 정보를 찾을 수 없어요.</p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            예약 조회 화면에서 현재 예약 상태를 확인해 주세요.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/lookup">예약 조회로 이동</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
      {/* 상단 정산 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {bank ? "계좌이체" : "보안 전자결제"}
          </span>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">예약 좌석 결제</h1>
        </div>
        <span className="rounded-md border border-border bg-card px-2.5 py-1 font-mono text-xs font-semibold text-foreground tabular-nums">
          {intent.reservationNumber}
        </span>
      </div>
      <p className="mt-1.5 text-sm font-medium text-muted-foreground">{intent.orderName}</p>

      {payable && secondsLeft !== null && (
        <div
          className={`mt-4 flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold tabular-nums ${
            secondsLeft > 0
              ? "border-primary/20 bg-accent/60 text-accent-foreground"
              : "border-destructive/25 bg-destructive/10 text-destructive"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {secondsLeft > 0
              ? "좌석 선점 유효시간 내 결제를 완료해 주세요."
              : "좌석 선점 시간이 만료되었을 수 있습니다. 예약 조회에서 확인해 주세요."}
          </span>
          {secondsLeft > 0 && (
            <span className="rounded bg-primary px-2 py-0.5 font-mono text-xs font-bold text-primary-foreground">
              {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </span>
          )}
        </div>
      )}

      {/* 정산 명세서 카드 */}
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card shadow-soft tabular-nums">
        <div className="border-b border-border bg-secondary/45 px-5 py-3 text-xs font-bold text-foreground">
          결제 금액 명세
        </div>
        <div className="space-y-2 p-5">
          {intent.discountAmount > 0 && (
            <>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>기본 투어 요금</span>
                <span>{formatPrice(intent.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-sm font-semibold text-primary">
                <span>할인 코드 차감</span>
                <span>-{formatPrice(intent.discountAmount)}</span>
              </div>
              <div className="border-t border-dashed border-border pt-2" />
            </>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold text-foreground">최종 결제 금액</span>
            <span className="text-2xl font-bold text-primary">{formatPrice(intent.amount)}</span>
          </div>
        </div>
      </div>

      {payable && !bank?.reported && intent.discountAmount === 0 && (
        <div className="mt-4 rounded-xl border border-border bg-card p-5 shadow-soft">
          <Label htmlFor="reward-code" className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            재참여 · 초대 할인 코드 적용
          </Label>
          <p className="mt-1 text-xs text-muted-foreground">
            마이페이지 또는 지인 초대로 발급받은 할인 코드가 있다면 입력해 주세요 (
            {REWARD_CONFIG.discountPercent}% 등 즉시 차감).
          </p>
          <div className="mt-2.5 flex gap-2">
            <Input
              id="reward-code"
              className="font-mono uppercase"
              value={rewardCode}
              maxLength={40}
              placeholder="할인 코드 입력 (예: NBAGAIN...)"
              onChange={(e) => setRewardCode(e.target.value.toUpperCase())}
            />
            <Button
              variant="outline"
              onClick={handleApplyCode}
              disabled={applying || rewardCode.trim().length < 4}
            >
              {applying ? "적용 중..." : "코드 적용"}
            </Button>
          </div>
        </div>
      )}

      {payable && bank ? (
        <BankDeposit intent={intent} bank={bank} />
      ) : payable ? (
        <div className="mt-5 space-y-4">
          <div
            id="toss-payment-methods"
            className="overflow-hidden rounded-xl border border-border bg-card p-2 shadow-soft"
          />
          <div
            id="toss-agreement"
            className="overflow-hidden rounded-xl border border-border bg-card p-2 shadow-soft"
          />
          <RefundPolicyCard
            agreed={policyAgreed}
            onAgreedChange={setPolicyAgreed}
            id="payment-policy-agree"
          />
          <Button
            size="lg"
            className="h-12 w-full text-base font-bold tabular-nums"
            disabled={!ready || requesting || !policyAgreed}
            onClick={handlePay}
          >
            {requesting ? "보안 결제창 호출 중..." : `${formatPrice(intent.amount)} 안전 결제하기`}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            토스페이먼츠를 통해 신용·체크카드, 간편결제, 계좌이체를 지원합니다.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-border bg-card p-6 text-center shadow-soft">
          <p className="font-bold text-foreground">
            {intent.paymentStatus === "paid"
              ? "이미 결제가 완료된 예약 건입니다."
              : "현재 결제를 진행할 수 없는 예약 상태입니다."}
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link
              to="/complete/$reservationNumber"
              params={{ reservationNumber: intent.reservationNumber }}
            >
              예약 상세 내역 확인
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
