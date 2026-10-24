import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  code: z.string().catch(""),
  message: z.string().catch(""),
  orderId: z.string().catch(""),
});

export const Route = createFileRoute("/payment/fail")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "결제 실패 — 낭만버스" },
      { name: "description", content: "결제가 완료되지 않았어요. 다시 시도하거나 예약 내역을 확인해 주세요." },
      { property: "og:title", content: "결제 실패 — 낭만버스" },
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
    <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
      <h1 className="text-3xl font-bold">결제가 완료되지 않았어요</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {message || "결제가 취소되었거나 승인되지 않았어요. 다시 시도해 주세요."}
      </p>
      {code && <p className="mt-1 text-xs text-muted-foreground">오류 코드 {code}</p>}

      <div className="mt-8 rounded-2xl bg-card p-6 text-left shadow-soft">
        <p className="text-sm text-muted-foreground">
          좌석은 예약 후 30분 동안만 확보돼요. 시간이 지나면 예약이 자동으로 취소되고 좌석이 다시 열립니다.
        </p>
        {orderId && (
          <p className="mt-2 text-sm">
            예약번호 <span className="font-semibold">{orderId}</span>
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {orderId && (
          <Button asChild size="lg">
            <Link to="/payment/$reservationNumber" params={{ reservationNumber: orderId }}>
              다시 결제하기
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" size="lg">
          <Link to="/lookup">예약 조회하기</Link>
        </Button>
      </div>
    </div>
  );
}
