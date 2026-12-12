import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { confirmPayment } from "@/lib/payments.functions";
import { recallBookingContact } from "@/lib/booking-contact";

const searchSchema = z.object({
  paymentKey: z.string().catch(""),
  orderId: z.string().catch(""),
  amount: z.coerce.number().catch(0),
});

export const Route = createFileRoute("/payment/success")({
  staticData: { sitemap: false },
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "결제 확인 중 — 재미로여행" },
      { name: "description", content: "결제 승인 결과를 확인하고 예약을 확정하는 중입니다." },
      { property: "og:title", content: "결제 확인 중 — 재미로여행" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "결제 승인 결과를 확인하고 예약을 확정하는 중입니다.",
      },
    ],
  }),
  component: PaymentSuccessPage,
});

function PaymentSuccessPage() {
  const { paymentKey, orderId, amount } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const confirm = useServerFn(confirmPayment);
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!paymentKey || !orderId || !amount) {
      setMessage("결제 정보가 올바르지 않아요. 예약 조회에서 상태를 확인해 주세요.");
      return;
    }

    (async () => {
      try {
        const confirmed = await confirm({ data: { paymentKey, orderId, amount } });
        // 서버 응답은 개인정보를 가려서 오므로, 이 기기에서 예약한 경우에만 기억해 둔 값으로 채웁니다.
        const contact = recallBookingContact(confirmed.reservationNumber);
        const reservation = contact
          ? {
              ...confirmed,
              customerName: contact.customerName || confirmed.customerName,
              phone: contact.phone,
              note: contact.note,
            }
          : confirmed;
        queryClient.setQueryData(["reservation", reservation.reservationNumber], reservation);
        await queryClient.invalidateQueries({ queryKey: ["tours"] });
        if (reservation.tour) {
          await queryClient.invalidateQueries({ queryKey: ["tour", reservation.tour.id] });
        }
        navigate({
          to: "/complete/$reservationNumber",
          params: { reservationNumber: reservation.reservationNumber },
          replace: true,
        });
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "결제 승인에 실패했어요.");
      }
    })();
  }, [amount, confirm, navigate, orderId, paymentKey, queryClient]);

  if (message) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-20">
        <div className="rounded-xl border border-border bg-card p-8 text-center shadow-soft">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-bold">결제 승인을 완료하지 못했어요</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
          <Button asChild className="mt-6 w-full">
            <Link to="/lookup">예약 조회에서 상태 확인하기</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-20">
      <div className="rounded-xl border border-border bg-card p-8 text-center shadow-soft">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-bold">결제 승인을 확인하고 있습니다</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          좌석 확정 처리 중입니다. 잠시만 기다려 주시고 화면을 닫지 마세요.
        </p>
      </div>
    </div>
  );
}
