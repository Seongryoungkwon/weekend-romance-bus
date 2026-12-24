import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, Copy, MapPin, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatFullDate, formatPrice } from "@/lib/format";
import { OpenChatCard } from "@/components/open-chat-card";
import { InviteCard } from "@/components/invite-card";
import { PRE_DEPARTURE_NOTICE } from "@/lib/boarding-points";
import { recallBookingGroup } from "@/lib/booking-contact";
import { formatReservationNumber } from "@/lib/reservation-number";

import type { ReservationDetail } from "@/lib/reservations.functions";

export const Route = createFileRoute("/complete/$reservationNumber")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "예약 완료 — 재미로여행" },
      {
        name: "description",
        content: "재미로여행 주말 당일버스투어 예약이 정상적으로 접수되었습니다.",
      },
      { property: "og:title", content: "예약 완료 — 재미로여행" },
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
  const reservation = queryClient.getQueryData<ReservationDetail>([
    "reservation",
    reservationNumber,
  ]);
  const [group] = useState(() => recallBookingGroup(reservationNumber));
  const formattedRnum = formatReservationNumber(reservationNumber);

  async function copyRnum() {
    try {
      await navigator.clipboard.writeText(formattedRnum);
      toast.success("예약번호를 복사했어요.");
    } catch {
      toast.error("예약번호 복사에 실패했어요.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-12">
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lift">
        {/* 상단 네이비 확정 헤더 */}
        <div className="bg-navy px-6 py-7 text-center text-navy-foreground">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-forest text-forest-foreground shadow-soft">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            예약이 정상 처리되었습니다
          </h1>
          <p className="mt-1.5 text-xs text-navy-foreground/75 sm:text-sm">
            출발 전일 저녁 안내 문자 및 탑승 정보를 발송해 드립니다.
          </p>
        </div>

        <div className="p-6 sm:p-7">
          {/* 보딩패스 스타일 예약번호 박스 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-primary/35 bg-accent/45 px-5 py-4 tabular-nums">
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                예약번호 (RESERVATION NO.)
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold tracking-wider text-primary sm:text-2xl">
                {formattedRnum}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={copyRnum}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              번호 복사
            </Button>
          </div>

          {reservation?.tour ? (
            <div className="mt-5 overflow-hidden rounded-xl border border-border text-left tabular-nums">
              <img
                src={reservation.tour.coverImage}
                alt={`${reservation.tour.title} 대표 사진`}
                loading="lazy"
                className="h-40 w-full object-cover"
              />
              <div className="space-y-2.5 p-5 text-sm">
                <p className="text-base font-bold text-foreground">{reservation.tour.title}</p>
                <div className="grid gap-1.5 text-xs text-muted-foreground sm:text-sm">
                  <p className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                    {formatFullDate(reservation.tour.departDate)}
                  </p>
                  <p className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                    탑승 위치:{" "}
                    <strong className="font-medium text-foreground">
                      {reservation.boardingPoint}
                    </strong>
                  </p>
                  <p className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                    {reservation.customerName}님 외 총 {reservation.headcount}명
                  </p>
                </div>
                {reservation.note && (
                  <p className="rounded-lg bg-secondary/65 p-3 text-xs text-muted-foreground">
                    요청사항: {reservation.note}
                  </p>
                )}
                <div className="flex items-baseline justify-between border-t border-border pt-3">
                  <span className="text-xs font-semibold text-muted-foreground">결제 금액</span>
                  <span className="text-lg font-bold text-foreground">
                    {formatPrice(reservation.totalPrice)}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-5 rounded-lg bg-secondary/50 p-4 text-center text-xs text-muted-foreground sm:text-sm">
              상세 예약 내역은 예약조회 메뉴에서 예약번호와 연락처로 언제든 열람할 수 있습니다.
            </p>
          )}

          <p className="mt-5 rounded-lg border border-border/80 bg-secondary/45 p-3.5 text-left text-xs leading-relaxed text-muted-foreground">
            {PRE_DEPARTURE_NOTICE}
          </p>

          {reservation?.tour?.openChatUrl && (
            <div className="mt-5">
              <OpenChatCard url={reservation.tour.openChatUrl} tourTitle={reservation.tour.title} />
            </div>
          )}

          {reservation?.phone && (
            <div className="mt-5">
              <InviteCard reservationNumber={reservationNumber} phone={reservation.phone} />
            </div>
          )}

          {group && (
            <Button asChild size="lg" className="mt-6 w-full">
              <Link to="/groups" search={group}>
                모임으로 돌아가기
              </Link>
            </Button>
          )}
          <div className={`${group ? "mt-2" : "mt-6"} flex flex-col gap-2 sm:flex-row`}>
            <Button asChild size="lg" variant={group ? "outline" : "default"} className="flex-1">
              <Link to="/status" search={{ rnum: reservationNumber }}>
                출발상태 실시간 확인
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="flex-1">
              <Link to="/lookup">예약 조회 · 관리</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="flex-1">
              <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
                다른 노선 보기
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
