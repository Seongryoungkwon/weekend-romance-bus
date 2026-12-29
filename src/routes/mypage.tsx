import { RewardLounge } from "@/components/reward-lounge";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BusFront, CalendarCheck, ChevronRight, Mail, Phone, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

import { RefundPolicyCard } from "@/components/refund-policy-card";
import { BUSINESS, contactPhone } from "@/lib/business-info";
import { WishlistSection } from "@/components/wishlist-section";
import { formatFullDate } from "@/lib/format";
import { CollapsingTitle } from "@/components/collapsing-title";
import {
  clearRecentReservations,
  loadRecentReservations,
  type RecentReservation,
} from "@/lib/recent-reservations";

export const Route = createFileRoute("/mypage")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "마이페이지 — 재미로여행" },
      {
        name: "description",
        content:
          "이 기기에서 예약한 재미로여행 투어 기록과 취소 · 환불 정책, 예약 문의 안내를 확인하세요.",
      },
      { property: "og:title", content: "마이페이지 — 재미로여행" },
      {
        property: "og:description",
        content: "최근 예약 기록과 취소 · 환불 정책을 한곳에서 확인해요.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyPage,
});

function MyPage() {
  const [recent, setRecent] = useState<RecentReservation[]>([]);

  useEffect(() => {
    const records = loadRecentReservations();
    setRecent(records);
  }, []);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <CollapsingTitle>마이페이지 · 혜택 라운지</CollapsingTitle>
      <p className="mt-1.5 text-sm text-muted-foreground">
        비회원 예약 서비스로 운영되며, 현재 기기에 저장된 최근 예약 기록과 리워드 혜택을 관리합니다.
      </p>

      <Link to="/club" className="mt-5 block rounded-xl border border-border bg-card p-5">
        <strong>재미로클럽 · 내 모임 관리 →</strong>
        <p className="mt-1 text-sm">회원과 출석, 회비 장부, 정산, 공지와 투표</p>
      </Link>
      <Link to="/groups" className="mt-5 block rounded-xl bg-navy p-5 text-navy-foreground">
        <strong>내 모임과 여행여권 보기 →</strong>
        <p className="mt-1 text-sm">모임 투표와 여행 준비, 공동경비, 다음 여행까지</p>
      </Link>
      {/* 최근 예약 섹션 */}
      <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold sm:text-lg">최근 예약 기록</h2>
          {recent.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs text-muted-foreground"
              onClick={() => {
                clearRecentReservations();
                setRecent([]);
              }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              기기 기록 삭제
            </Button>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-border bg-secondary/40 p-5 text-center">
            <p className="text-sm text-muted-foreground">
              현재 기기에 저장된 예약 기록이 없습니다.
            </p>
            <Link to="/tours" search={{ q: "", date: "", theme: "", price: "all" }}>
              <Button className="mt-3 gap-2" size="sm">
                <Ticket className="h-4 w-4" aria-hidden="true" />
                주말 노선 둘러보기
              </Button>
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border/80 tabular-nums">
            {recent.map((item) => (
              <li
                key={item.reservationNumber}
                className="p-4 transition-colors hover:bg-secondary/35"
              >
                <Link
                  to="/lookup"
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-foreground">
                      {item.tourTitle}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.departDate ? `${formatFullDate(item.departDate)} · ` : ""}
                      예약번호{" "}
                      <span className="font-mono font-semibold">{item.reservationNumber}</span>
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
                <div className="mt-2.5 border-t border-border/60 pt-2">
                  <Link
                    to="/status"
                    search={{ rnum: item.reservationNumber }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <BusFront className="h-3.5 w-3.5" aria-hidden="true" />
                    출발확정 상태 실시간 조회
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Link to="/lookup" className="block">
            <Button variant="outline" className="w-full gap-2">
              <CalendarCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              예약번호로 조회 · 취소
            </Button>
          </Link>
          <Link
            to="/status"
            search={{ rnum: recent[0]?.reservationNumber ?? "" }}
            className="block"
          >
            <Button variant="outline" className="w-full gap-2">
              <BusFront className="h-4 w-4 text-primary" aria-hidden="true" />
              투어 출발상태 확인
            </Button>
          </Link>
        </div>
      </section>

      <WishlistSection />

      <RewardLounge
        key={recent[0]?.reservationNumber ?? ""}
        initialNumber={recent[0]?.reservationNumber ?? ""}
      />

      <section className="mt-6 grid gap-4 sm:grid-cols-[1.4fr_1fr]">
        <RefundPolicyCard />
        <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-soft">
          <div>
            <h2 className="text-sm font-bold sm:text-base">고객 지원 센터</h2>
            <p className="mt-1 text-xs text-muted-foreground">예약 변경 및 단체 문의</p>
          </div>
          <div className="mt-4">
            {contactPhone() && (
              <a
                href={`tel:${contactPhone()}`}
                className="inline-flex items-center gap-1.5 text-lg font-bold text-primary tabular-nums"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {contactPhone()}
              </a>
            )}
            <a
              href={`mailto:${BUSINESS.email}`}
              className="flex items-center gap-1.5 text-sm font-bold break-all text-primary"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              {BUSINESS.email}
            </a>
            <p className="mt-0.5 text-xs text-muted-foreground">이메일로 문의해 주세요.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
