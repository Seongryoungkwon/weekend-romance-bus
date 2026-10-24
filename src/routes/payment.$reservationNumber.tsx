import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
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
  head: () => ({
    meta: [
      { title: "결제하기 — 낭만버스" },
      { name: "description", content: "예약한 주말 당일버스투어 좌석의 결제를 안전하게 진행하세요." },
      { property: "og:title", content: "결제하기 — 낭만버스" },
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
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(target).getTime() - Date.now()) / 1000)));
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
  const { data: intent, isLoading, error } = useQuery({
    queryKey: ["payment-intent", reservationNumber],
    queryFn: () => fetchIntent({ data: { reservationNumber } }),
    retry: false,
  });

  const widgetsRef = useRef<Widgets | null>(null);
  const [ready, setReady] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [policyAgreed, setPolicyAgreed] = useState(false);
  const secondsLeft = useCountdown(intent?.holdExpiresAt ?? null);

  const payable = intent?.status === "pending" && intent.paymentStatus !== "paid";

  useEffect(() => {
    if (!intent || !payable) return;
    let cancelled = false;

    (async () => {
      try {
        const { loadTossPayments, ANONYMOUS } = await import("@tosspayments/tosspayments-sdk");
        const tossPayments = await loadTossPayments(TOSS_CLIENT_KEY);
        if (cancelled) return;
        const widgets = tossPayments.widgets({ customerKey: ANONYMOUS }) as unknown as Widgets;
        await widgets.setAmount({ currency: PAYMENT_CURRENCY, value: intent.amount });
        await Promise.all([
          widgets.renderPaymentMethods({ selector: "#toss-payment-methods", variantKey: PAYMENT_METHOD_VARIANT }),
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
    return <p className="py-24 text-center text-sm text-muted-foreground">결제 정보를 불러오는 중이에요...</p>;
  }

  if (error || !intent) {
    return (
      <div className="py-24 text-center">
        <p className="font-medium">결제 정보를 찾을 수 없어요.</p>
        <Link to="/lookup" className="mt-3 inline-block text-sm text-primary">
          예약 조회로 가기
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="text-3xl font-bold">결제하기</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        예약번호 <span className="font-semibold">{intent.reservationNumber}</span> · {intent.orderName}
      </p>

      <div className="mt-6 space-y-2 rounded-2xl bg-card p-6 shadow-soft">
        {intent.discountAmount > 0 && (
          <>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>투어 금액</span>
              <span>{formatPrice(intent.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-sm text-primary">
              <span>재참여 할인 ({intent.discountCode})</span>
              <span>-{formatPrice(intent.discountAmount)}</span>
            </div>
          </>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">결제 금액</span>
          <span className="text-2xl font-bold text-primary">{formatPrice(intent.amount)}</span>
        </div>
      </div>

      {payable && intent.discountAmount === 0 && (
        <div className="mt-4 rounded-2xl bg-card p-6 shadow-soft">
          <Label htmlFor="reward-code">지난 투어 참여 할인 코드</Label>
          <p className="mt-1 text-xs text-muted-foreground">
            지난 투어에 참여하셨다면 마이페이지에서 받은 코드를 입력해 보세요 ({REWARD_CONFIG.discountPercent}% 할인).
          </p>
          <div className="mt-2 flex gap-2">
            <Input
              id="reward-code"
              value={rewardCode}
              maxLength={40}
              placeholder="NBAGAINXXXXXX"
              onChange={(e) => setRewardCode(e.target.value.toUpperCase())}
            />
            <Button variant="outline" onClick={handleApplyCode} disabled={applying || rewardCode.trim().length < 4}>
              {applying ? "적용 중..." : "적용"}
            </Button>
          </div>
        </div>
      )}

      {payable && secondsLeft !== null && (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {secondsLeft > 0
            ? `좌석은 ${Math.floor(secondsLeft / 60)}분 ${secondsLeft % 60}초 동안 확보돼요. 시간이 지나면 예약이 자동 취소됩니다.`
            : "좌석 확보 시간이 지나 예약이 취소되었을 수 있어요. 예약 조회에서 확인해 주세요."}
        </p>
      )}

      {payable ? (
        <div className="mt-6 space-y-4">
          <div id="toss-payment-methods" className="rounded-2xl bg-card p-2 shadow-soft" />
          <div id="toss-agreement" className="rounded-2xl bg-card p-2 shadow-soft" />
          <RefundPolicyCard agreed={policyAgreed} onAgreedChange={setPolicyAgreed} id="payment-policy-agree" />
          <Button
            size="lg"
            className="w-full"
            disabled={!ready || requesting || !policyAgreed}
            onClick={handlePay}
          >
            {requesting ? "결제창을 여는 중..." : `${formatPrice(intent.amount)} 결제하기`}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            카드·계좌이체 등 원하는 방법으로 결제할 수 있어요.
          </p>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl bg-card p-6 text-center shadow-soft">
          <p className="font-medium">
            {intent.paymentStatus === "paid"
              ? "이미 결제가 완료된 예약이에요."
              : "이 예약은 결제를 진행할 수 없는 상태예요."}
          </p>
          <Link
            to="/complete/$reservationNumber"
            params={{ reservationNumber: intent.reservationNumber }}
            className="mt-3 inline-block text-sm text-primary"
          >
            예약 내역 보기
          </Link>
        </div>
      )}
    </div>
  );
}
