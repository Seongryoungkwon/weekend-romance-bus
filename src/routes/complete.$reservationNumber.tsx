import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFullDate, formatPrice } from "@/lib/format";
import { OpenChatCard } from "@/components/open-chat-card";
import { InviteCard } from "@/components/invite-card";
import { PRE_DEPARTURE_NOTICE } from "@/lib/boarding-points";
import { formatReservationNumber } from "@/lib/reservation-number";

import type { ReservationDetail } from "@/lib/reservations.functions";

export const Route = createFileRoute("/complete/$reservationNumber")({
  head: () => ({
    meta: [
      { title: "예약 완료 — 낭만버스" },
      { name: "description", content: "낭만버스 주말 당일버스투어 예약이 정상적으로 접수되었습니다." },
      { property: "og:title", content: "예약 완료 — 낭만버스" },
      { property: "og:description", content: "주말 당일버스투어 예약 접수 완료 안내." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  ssr: false,
  component: CompletePage,
});

function CompletePage() {
  const { reservationNumber } = Route.useParams();
  const queryClient = useQueryClient();
  const reservation = queryClient.getQueryData<ReservationDetail>(["reservation", reservationNumber]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-14">
      <div className="rounded-3xl bg-card p-8 text-center shadow-lift">
        <CheckCircle2 className="mx-auto h-14 w-14 text-forest" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold">예약이 접수되었어요!</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          담당자가 확인 후 문자로 안내드릴게요. 결제는 출발 전에 별도로 안내됩니다.
        </p>

        <div className="mt-6 rounded-2xl bg-secondary px-6 py-5">
          <p className="text-xs text-muted-foreground">예약번호</p>
          <p className="mt-1 font-display text-2xl font-bold tracking-wider">{formatReservationNumber(reservationNumber)}</p>
        </div>

        {reservation?.tour ? (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border text-left">
            <img
              src={reservation.tour.coverImage}
              alt={`${reservation.tour.title} 대표 사진`}
              loading="lazy"
              className="h-40 w-full object-cover"
            />
            <div className="space-y-2 p-5 text-sm">
              <p className="text-base font-semibold">{reservation.tour.title}</p>
              <p className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                {formatFullDate(reservation.tour.departDate)}
              </p>
              <p className="inline-flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                탑승 위치 {reservation.boardingPoint}
              </p>
              <p className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Users className="h-4 w-4" aria-hidden="true" />
                {reservation.customerName}님 외 총 {reservation.headcount}명
              </p>
              {reservation.note && (
                <p className="rounded-xl bg-secondary p-3 text-muted-foreground">요청사항: {reservation.note}</p>
              )}
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-muted-foreground">총 금액 (결제 예정)</span>
                <span className="text-lg font-bold">{formatPrice(reservation.totalPrice)}</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            예약 상세 내용은 예약조회에서 예약번호와 연락처로 확인할 수 있어요.
          </p>
        )}

        <p className="mt-6 rounded-2xl bg-secondary p-4 text-left text-sm text-muted-foreground">
          {PRE_DEPARTURE_NOTICE}
        </p>

        {reservation?.tour?.openChatUrl && (
          <div className="mt-6">
            <OpenChatCard url={reservation.tour.openChatUrl} tourTitle={reservation.tour.title} />
          </div>
        )}

        {reservation?.phone && (
          <div className="mt-6">
            <InviteCard reservationNumber={reservationNumber} phone={reservation.phone} />
          </div>
        )}


        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild size="lg">
            <Link to="/status" search={{ rnum: reservationNumber }}>
              내 예약 출발상태 확인하기
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/lookup">예약 조회하기</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
              다른 투어 보기
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
