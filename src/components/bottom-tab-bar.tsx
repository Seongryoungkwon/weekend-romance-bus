import { Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, Home, Search, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";

/** 모바일 전용 하단 고정 탭바. 모임여행과 재미로클럽을 각각 독립 탭으로 분리합니다. */
export function BottomTabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // 투어 상세는 화면 아래에 예약 버튼이 고정되므로 메뉴를 겹치지 않습니다.
  if (/^\/tours\/[^/]+/.test(pathname)) return null;

  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1.5">
        <TabItem to="/" active={pathname === "/"} icon={Home} label="홈" />
        <TabItem
          to="/tours"
          search={{ q: "", date: "", theme: "", price: "all" }}
          active={pathname.startsWith("/tours")}
          icon={Search}
          label="투어찾기"
        />
        <TabItem
          to="/groups"
          active={pathname.startsWith("/groups") || pathname.startsWith("/group-tour")}
          icon={Users}
          label="모임여행"
        />
        <TabItem
          to="/club"
          active={pathname.startsWith("/club") || pathname.startsWith("/jaemiro-club")}
          icon={BookOpen}
          label="재미로클럽"
        />
        <TabItem
          to="/mypage"
          active={pathname.startsWith("/mypage") || pathname.startsWith("/lookup")}
          icon={User}
          label="마이페이지"
        />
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
  to: "/" | "/tours" | "/groups" | "/club" | "/mypage";
  search?: { q: string; date: string; theme: string; price: string };
  active: boolean;
  icon: typeof Home;
  label: string;
}) {
  return (
    <li>
      <Link
        to={to}
        {...(search ? { search } : {})}
        className={cn(
          "group relative flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-xs font-bold tracking-tight transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35 motion-reduce:transition-none",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground",
        )}
        aria-current={active ? "page" : undefined}
      >
        <span className="relative flex h-7 w-10 items-center justify-center">
          <Icon
            strokeWidth={active ? 2.5 : 2}
            className="h-5.5 w-5.5 transition-transform duration-150 group-active:scale-92 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </span>
        <span className="whitespace-nowrap">{label}</span>
      </Link>
    </li>
  );
}
