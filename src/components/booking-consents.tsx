import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { REFUND_POLICY_RULES } from "@/lib/refund-policy";
import { BOOKING_PRIVACY_SUMMARY, REQUIRED_CONSENT_LABELS } from "@/lib/required-consent";
import { cn } from "@/lib/utils";

type Props = {
  termsAgreed: boolean;
  onTermsChange: (value: boolean) => void;
  privacyAgreed: boolean;
  onPrivacyChange: (value: boolean) => void;
};

function ConsentItem({
  id,
  label,
  checked,
  onChange,
  defaultOpen = false,
  children,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(value) => onChange(value === true)}
            className="mt-0.5 shrink-0"
          />
          <Label htmlFor={id} className="block min-w-0 cursor-pointer text-xs font-semibold leading-relaxed">
            {label}
          </Label>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={`${id}-detail`}
          className="inline-flex shrink-0 items-center gap-0.5 rounded px-1 py-0.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
        >
          {open ? "접기" : "펼쳐보기"}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
      </div>
      <div
        id={`${id}-detail`}
        hidden={!open}
        className="mt-2 rounded-md bg-card p-3 text-xs leading-relaxed break-keep text-muted-foreground"
      >
        {children}
      </div>
    </div>
  );
}

/** 결제 전 필수 동의 (이용약관·취소·환불 규정, 개인정보 수집·이용) */
export function BookingConsents({ termsAgreed, onTermsChange, privacyAgreed, onPrivacyChange }: Props) {
  return (
    <fieldset className="space-y-3 rounded-lg border border-border bg-secondary/45 p-3.5 sm:p-4">
      <legend className="sr-only">필수 동의</legend>
      <ConsentItem
        id="consent-terms"
        label={REQUIRED_CONSENT_LABELS.terms}
        checked={termsAgreed}
        onChange={onTermsChange}
        defaultOpen
      >
        <p className="font-semibold text-foreground">취소 · 환불 규정</p>
        <ul className="mt-1 space-y-1 tabular-nums">
          {REFUND_POLICY_RULES.map((rule) => (
            <li key={rule}>· {rule}</li>
          ))}
        </ul>
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          <Link to="/terms" target="_blank" className="font-semibold text-primary underline underline-offset-2">
            이용약관 전문 보기
          </Link>
          <Link to="/refund" target="_blank" className="font-semibold text-primary underline underline-offset-2">
            취소·환불 규정 보기
          </Link>
        </p>
      </ConsentItem>
      <div className="border-t border-border/70" />
      <ConsentItem
        id="consent-privacy"
        label={REQUIRED_CONSENT_LABELS.privacy}
        checked={privacyAgreed}
        onChange={onPrivacyChange}
      >
        <dl className="space-y-1.5">
          <div>
            <dt className="font-semibold text-foreground">수집 항목</dt>
            <dd>{BOOKING_PRIVACY_SUMMARY.items}</dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">이용 목적</dt>
            <dd>{BOOKING_PRIVACY_SUMMARY.purpose}</dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">보유 기간</dt>
            <dd>{BOOKING_PRIVACY_SUMMARY.retention}</dd>
          </div>
        </dl>
        <p className="mt-2">{BOOKING_PRIVACY_SUMMARY.refusal}</p>
        <p className="mt-2">
          <Link to="/privacy" target="_blank" className="font-semibold text-primary underline underline-offset-2">
            개인정보처리방침 전문 보기
          </Link>
        </p>
      </ConsentItem>
    </fieldset>
  );
}
