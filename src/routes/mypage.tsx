import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarCheck, ChevronRight, Phone, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RefundPolicyCard } from "@/components/refund-policy-card";
import { formatFullDate } from "@/lib/format";
import {
  clearRecentReservations,
  loadRecentReservations,
  type RecentReservation,
} from "@/lib/recent-reservations";

export const Route = createFileRoute("/mypage")({
  head: () => ({
    meta: [
      { title: "마이페이지 — 낭만버스" },
      {
        name: "description",
        content: "이 기기에서 예약한 낭만버스 투어 기록과 취소 · 환불 정책, 예약 문의 안내를 확인하세요.",
      },
      { property: "og:title", content: "마이페이지 — 낭만버스" },
      { property: "og:description", content: "최근 예약 기록과 취소 · 환불 정책을 한곳에서 확인해요." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyPage,
});

function MyPage() {
  const [recent, setRecent] = useState<RecentReservation[]>([]);

  useEffect(() => {
    setRecent(loadRecentReservations());
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">마이페이지</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        비회원 예약이라 이 기기에 남은 예약 기록만 보여드려요.
      </p>

      <section className="mt-6 rounded-2xl bg-card p-6 shadow-soft">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="truncate text-lg font-bold">최근 예약</h2>
          {recent.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 gap-1.5 text-muted-foreground"
              onClick={() => {
                clearRecentReservations();
                setRecent([]);
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              기록 지우기
            </Button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="mt-4 rounded-xl bg-secondary p-5 text-center">
            <p className="text-sm text-muted-foreground">아직 이 기기에서 예약한 기록이 없어요.</p>
            <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
              <Button className="mt-3 gap-2">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                투어 둘러보기
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {recent.map((item) => (
              <li key={item.reservationNumber}>
                <Link
                  to="/lookup"
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-secondary p-4 transition-colors hover:bg-muted"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{item.tourTitle}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.departDate ? `${formatFullDate(item.departDate)} · ` : ""}예약번호 {item.reservationNumber}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Link to="/lookup" className="mt-4 block">
          <Button variant="outline" className="w-full gap-2">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            예약번호로 조회 · 취소하기
          </Button>
        </Link>
      </section>

      <section className="mt-6 space-y-4">
        <RefundPolicyCard />
        <div className="rounded-2xl bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">예약 문의</h2>
          <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="h-4 w-4" aria-hidden="true" />
            1544-0000 · 평일 09:00-18:00
          </p>
        </div>
      </section>
    </div>
  );
}
