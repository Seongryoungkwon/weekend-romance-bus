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
    <section className="rounded-lg border border-border bg-secondary/45 p-3.5 sm:p-4">
      <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-tight text-foreground sm:text-sm">
        <Info className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        취소 · 환불 규정 안내
      </h3>
      <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted-foreground tabular-nums">
        {REFUND_POLICY_RULES.map((rule) => (
          <li key={rule}>· {rule}</li>
        ))}
      </ul>
      {onAgreedChange && (
        <label
          htmlFor={id}
          className="mt-3 flex cursor-pointer items-start gap-2 border-t border-border/70 pt-2.5 text-xs font-semibold text-foreground"
        >
          <input
            id={id}
            type="checkbox"
            checked={Boolean(agreed)}
            onChange={(e) => onAgreedChange(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
          />
          <span>위 취소 · 환불 규정을 확인하였으며 이에 동의합니다. (필수)</span>
        </label>
      )}
    </section>
  );
}
