import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Home, Search, Ticket, User } from "lucide-react";
import { toursQuery } from "@/lib/tours";

/** 모바일 전용 하단 고정 탭바. 데스크톱에서는 상단 네비를 사용합니다. */
export function BottomTabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { data: tours = [] } = useQuery(toursQuery);
  const soonest = tours.find((t) => t.status === "open" && t.remaining_seats > 0);

  const isHome = pathname === "/";
  const isTours = pathname.startsWith("/tours");
  const isLookup = pathname.startsWith("/lookup");
  const isMypage = pathname.startsWith("/mypage");

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/70 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
        <TabItem to="/" active={isHome} icon={Home} label="홈" />
        <TabItem
          to="/tours"
          search={{ q: "", date: "", theme: "", price: "all" }}
          active={isTours && !pathname.includes("/tours/")}
          icon={Search}
          label="투어찾기"
        />

        <li className="relative flex justify-center">
          {soonest ? (
            <Link
              to="/tours/$tourId"
              params={{ tourId: soonest.id }}
              className="warm-gradient absolute -top-9 flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full text-primary-foreground shadow-lift"
            >
              <Ticket className="h-5 w-5" aria-hidden="true" />
              <span className="text-[0.65rem] font-bold">예약하기</span>
            </Link>
          ) : (
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              className="warm-gradient absolute -top-9 flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full text-primary-foreground shadow-lift"
            >
              <Ticket className="h-5 w-5" aria-hidden="true" />
              <span className="text-[0.65rem] font-bold">예약하기</span>
            </Link>
          )}
        </li>

        <TabItem to="/lookup" active={isLookup} icon={CalendarCheck} label="예약조회" />
        <TabItem to="/mypage" active={isMypage} icon={User} label="마이페이지" />
      </ul>
    </nav>
  );
}

function TabItem({
  to,
  search,
  active,
  icon: Icon,
  label,
}: {
  to: string;
  search?: { q: string; date: string; theme: string; price: string };
  active: boolean;
  icon: typeof Home;
  label: string;
}) {
  const className = active
    ? "flex flex-col items-center gap-1 text-primary"
    : "flex flex-col items-center gap-1 text-muted-foreground";

  return (
    <li>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <Link to={to as any} search={search as any} className={className} aria-current={active ? "page" : undefined}>
        <Icon className={active ? "h-5 w-5" : "h-5 w-5"} aria-hidden="true" />
        <span className="text-[0.65rem] font-medium">{label}</span>
      </Link>
    </li>
  );
}
