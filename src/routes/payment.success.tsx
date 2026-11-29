import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { confirmPayment } from "@/lib/payments.functions";
import { recallBookingContact } from "@/lib/booking-contact";

const searchSchema = z.object({
  paymentKey: z.string().catch(""),
  orderId: z.string().catch(""),
  amount: z.coerce.number().catch(0),
});

export const Route = createFileRoute("/payment/success")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "결제 확인 중 — 낭만버스" },
      { name: "description", content: "결제 승인 결과를 확인하고 예약을 확정하는 중입니다." },
      { property: "og:title", content: "결제 확인 중 — 낭만버스" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:description", content: "결제 승인 결과를 확인하고 예약을 확정하는 중입니다." },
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
          ? { ...confirmed, customerName: contact.customerName || confirmed.customerName, phone: contact.phone, note: contact.note }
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
      <div className="mx-auto w-full max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-bold">결제를 완료하지 못했어요</h1>
        <p className="mt-3 text-sm text-muted-foreground">{message}</p>
        <Link to="/lookup" className="mt-6 inline-block text-sm font-medium text-primary">
          예약 조회로 가기
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">결제를 확인하고 있어요</h1>
      <p className="mt-3 text-sm text-muted-foreground">잠시만 기다려 주세요. 창을 닫지 말아 주세요.</p>
    </div>
  );
}
