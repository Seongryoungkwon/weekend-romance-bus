import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPaymentSettings, savePaymentSettings } from "@/lib/admin-reservations.functions";
import { isTestTossKey, paymentSettingsSchema, type PaymentSettings } from "@/lib/bank-transfer";
import { TOSS_CLIENT_KEY } from "@/lib/payments-config";

const MODES = [
  { value: "toss", label: "토스 결제" },
  { value: "bank_transfer", label: "계좌이체" },
] as const;

/** 새 예약에 적용할 결제 방식과 입금 계좌 */
export function AdminPaymentSettings() {
  const read = useServerFn(getPaymentSettings);
  const save = useServerFn(savePaymentSettings);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-payment-settings"],
    queryFn: () => read(),
    retry: false,
  });
  const [draft, setDraft] = useState<PaymentSettings | null>(null);
  useEffect(() => {
    if (q.data) setDraft(q.data);
  }, [q.data]);

  const run = useMutation({
    mutationFn: async (value: PaymentSettings) => {
      const parsed = paymentSettingsSchema.safeParse(value);
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message ?? "입력을 확인해 주세요.");
      return save({ data: parsed.data });
    },
    onSuccess: () => {
      toast.success("결제 설정을 저장했어요. 새 예약부터 적용됩니다.");
      return qc.invalidateQueries({ queryKey: ["admin-payment-settings"] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (q.isError)
    return (
      <p role="alert" className="mt-4 text-sm">
        결제 설정을 읽지 못했어요.{" "}
        <button type="button" className="underline" onClick={() => void q.refetch()}>
          다시 시도
        </button>
      </p>
    );
  if (!draft || !q.data) return <p className="mt-4 text-sm">결제 설정을 불러오는 중…</p>;

  const field = (key: "bankName" | "accountNumber" | "accountHolder", label: string) => (
    <div>
      <Label htmlFor={`pay-${key}`}>{label}</Label>
      <Input
        id={`pay-${key}`}
        className="mt-1.5 tabular-nums"
        value={draft[key]}
        maxLength={key === "bankName" ? 30 : 40}
        inputMode={key === "accountNumber" ? "numeric" : "text"}
        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <div className="mt-4 space-y-4 rounded-lg border border-border bg-secondary/30 p-4">
      {q.data.mode === "toss" && isTestTossKey(TOSS_CLIENT_KEY) && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          지금 토스 키는 테스트용이라 결제해도 실제 돈이 들어오지 않습니다. 판매를 열기 전에 실제
          키를 넣거나 계좌이체로 바꿔 주세요.
        </p>
      )}
      <fieldset>
        <legend className="text-sm font-semibold">새 예약의 결제 방식</legend>
        <div className="mt-2 flex flex-wrap gap-4 text-sm">
          {MODES.map((m) => (
            <label key={m.value} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="payment-mode"
                className="h-4 w-4 accent-primary"
                checked={draft.mode === m.value}
                onChange={() => setDraft({ ...draft, mode: m.value })}
              />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-3">
        {field("bankName", "은행")}
        {field("accountNumber", "계좌번호")}
        {field("accountHolder", "예금주")}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        이미 접수된 예약의 결제 방식은 바뀌지 않습니다. 계좌를 바꾸면 입금 대기 중인 고객에게도 새
        계좌가 보입니다.
      </p>
      <Button type="button" disabled={run.isPending} onClick={() => run.mutate(draft)}>
        {run.isPending ? "저장 중..." : "결제 설정 저장"}
      </Button>
    </div>
  );
}
