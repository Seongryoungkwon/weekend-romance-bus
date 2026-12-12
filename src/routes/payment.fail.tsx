import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  code: z.string().catch(""),
  message: z.string().catch(""),
  orderId: z.string().catch(""),
});

export const Route = createFileRoute("/payment/fail")({
  staticData: { sitemap: false },
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "결제 실패 — 재미로여행" },
      {
        name: "description",
        content: "결제가 완료되지 않았어요. 다시 시도하거나 예약 내역을 확인해 주세요.",
      },
      { property: "og:title", content: "결제 실패 — 재미로여행" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:description", content: "결제가 완료되지 않았어요. 다시 시도해 주세요." },
    ],
  }),
  component: PaymentFailPage,
});

function PaymentFailPage() {
  const { code, message, orderId } = Route.useSearch();

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-16">
      <div className="rounded-xl border border-border bg-card p-6 text-center shadow-soft sm:p-8">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">결제가 완료되지 않았습니다</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {message || "결제가 취소되었거나 승인 과정에서 중단되었습니다. 다시 시도해 주세요."}
        </p>
        {code && <p className="mt-1 font-mono text-xs text-muted-foreground">오류 코드: {code}</p>}

        <div className="mt-6 rounded-lg border border-border/80 bg-secondary/45 p-4 text-left text-xs leading-relaxed text-muted-foreground tabular-nums">
          <p>
            선점된 좌석은 예약 접수 후 30분 동안 유지되며, 기한 내 미결제 시 자동으로 해제됩니다.
          </p>
          {orderId && (
            <p className="mt-2 font-medium text-foreground">
              예약번호: <span className="font-mono font-bold">{orderId}</span>
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {orderId && (
            <Button asChild size="lg" className="flex-1">
              <Link to="/payment/$reservationNumber" params={{ reservationNumber: orderId }}>
                결제 다시 시도하기
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="lg" className="flex-1">
            <Link to="/lookup">예약 조회하기</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
