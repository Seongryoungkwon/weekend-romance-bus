import { CheckCircle2, Copy, Mail, Phone, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BUSINESS, contactPhone } from "@/lib/business-info";
import { buildMailtoHref, type SavedInquiry } from "@/lib/jaemiro-inquiries";

export function InquirySuccessCard({
  inquiry,
  nextStepNotice,
  onReset,
}: {
  inquiry: SavedInquiry;
  nextStepNotice: string;
  onReset: () => void;
}) {
  const phone = contactPhone();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inquiry.summaryText);
      toast.success("접수 요약서를 클립보드에 복사했습니다.");
    } catch {
      toast.error("복사에 실패했습니다. 아래 요약 내용을 직접 선택해 복사해 주세요.");
    }
  }

  return (
    <div className="rounded-xl border border-forest/30 bg-forest/6 p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-forest text-forest-foreground">
            <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold text-forest uppercase tabular-nums">
              접수코드 {inquiry.id} · 기기 보관 완료
            </p>
            <h3 className="mt-0.5 text-base font-bold text-foreground sm:text-lg">
              {inquiry.kindLabel} 요약서가 준비되었습니다
            </h3>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="gap-1.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          새로 작성하기
        </Button>
      </div>

      <p className="mt-3 rounded-lg border border-border/80 bg-card p-3.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
        {nextStepNotice}
      </p>

      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-card p-4 font-sans text-xs leading-relaxed text-foreground tabular-nums sm:text-sm">
        {inquiry.summaryText}
      </pre>

      <div className={`mt-4 grid gap-2 ${phone ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        <Button type="button" onClick={handleCopy} className="w-full gap-1.5">
          <Copy className="h-4 w-4" aria-hidden="true" />
          요약서 복사 (카톡·밴드 전달용)
        </Button>
        <Button asChild variant="outline" className="w-full gap-1.5">
          <a
            href={buildMailtoHref(
              `[${BUSINESS.serviceName}] ${inquiry.kindLabel} (${inquiry.id})`,
              inquiry.summaryText,
            )}
          >
            <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
            이메일로 바로 전송
          </a>
        </Button>
        {phone && (
          <Button asChild variant="outline" className="w-full gap-1.5 tabular-nums">
            <a href={`tel:${phone.replace(/-/g, "")}`}>
              <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
              전화 문의 ({phone})
            </a>
          </Button>
        )}
      </div>

      <p className="mt-2.5 text-[11px] text-muted-foreground">
        작성하신 내역은 마이페이지에서도 다시 열람·복사할 수 있으며, 이메일({BUSINESS.email})로
        전송하시면 담당자가 확인 후 회신드립니다.
      </p>
    </div>
  );
}
