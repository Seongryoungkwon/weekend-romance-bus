import { Info } from "lucide-react";
import { REFUND_POLICY_RULES } from "@/lib/refund-policy";

type Props = {
  agreed?: boolean;
  onAgreedChange?: (value: boolean) => void;
  id?: string;
};

/** 취소 · 환불 정책 안내 (+ 선택적 동의 체크박스) */
export function RefundPolicyCard({ agreed, onAgreedChange, id = "refund-policy-agree" }: Props) {
  return (
    <section className="rounded-2xl border border-border bg-secondary/50 p-4">
      <h3 className="flex items-center gap-1.5 text-sm font-bold">
        <Info className="h-4 w-4 text-primary" aria-hidden="true" />
        취소 · 환불 정책
      </h3>
      <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted-foreground">
        {REFUND_POLICY_RULES.map((rule) => (
          <li key={rule}>· {rule}</li>
        ))}
      </ul>
      {onAgreedChange && (
        <label htmlFor={id} className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
          <input
            id={id}
            type="checkbox"
            checked={Boolean(agreed)}
            onChange={(e) => onAgreedChange(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
          />
          <span>위 취소 · 환불 정책을 확인했고 이에 동의해요. (필수)</span>
        </label>
      )}
    </section>
  );
}
