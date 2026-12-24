import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarCheck, Heart, Home, Search, User } from "lucide-react";
import { loadWishlist, subscribeWishlist } from "@/lib/wishlist";
import { WishlistSheet } from "@/components/wishlist-sheet";
import { cn } from "@/lib/utils";

/** 모바일 전용 하단 고정 탭바. 데스크톱에서는 상단 네비를 사용합니다. */
export function BottomTabBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const sync = () => setWishlistCount(loadWishlist().length);
    sync();
    return subscribeWishlist(sync);
  }, []);

  const isHome = pathname === "/";
  const isTours = pathname.startsWith("/tours");
  const isLookup = pathname.startsWith("/lookup");
  const isMypage = pathname.startsWith("/mypage");

  // 투어 상세는 화면 아래에 예약 버튼이 고정되므로 메뉴를 겹치지 않습니다.
  if (/^\/tours\/[^/]+/.test(pathname)) return null;

  return (
    <>
      <nav
        aria-label="주요 메뉴"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1.5">
          <TabItem to="/" active={isHome} icon={Home} label="홈" />
          <TabItem
            to="/tours"
            search={{ q: "", date: "", theme: "", price: "all" }}
            active={isTours && !pathname.includes("/tours/")}
            icon={Search}
            label="투어찾기"
          />
          <TabItem
            as="button"
            active={wishlistOpen}
            icon={Heart}
            label="찜"
            aria-label={`찜한 투어 보기${wishlistCount > 0 ? ` (${wishlistCount}개)` : ""}`}
            onClick={() => setWishlistOpen(true)}
            badge={
              wishlistCount > 0 ? (
                <span
                  key={wishlistCount}
                  aria-hidden="true"
                  className="badge-pop absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground tabular-nums"
                >
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              ) : null
            }
          />
          <TabItem to="/lookup" active={isLookup} icon={CalendarCheck} label="예약조회" />
          <TabItem to="/mypage" active={isMypage} icon={User} label="마이페이지" />
        </ul>
      </nav>
      <WishlistSheet open={wishlistOpen} onOpenChange={setWishlistOpen} />
    </>
  );
}

function TabItem({
  as = "link",
  to,
  search,
  onClick,
  active,
  icon: Icon,
  label,
  "aria-label": ariaLabel,
  badge,
}: {
  as?: "link" | "button";
  to?: "/" | "/tours" | "/lookup" | "/mypage";
  search?: { q: string; date: string; theme: string; price: string };
  onClick?: () => void;
  active: boolean;
  icon: typeof Home;
  label: string;
  "aria-label"?: string;
  badge?: ReactNode;
}) {
  const className = cn(
    "group relative flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-xs font-bold tracking-tight transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35 motion-reduce:transition-none",
    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
  );

  const content = (
    <>
      <span
        className={cn(
          "relative flex h-7 w-10 items-center justify-center rounded-lg transition-colors duration-150 motion-reduce:transition-none",
          active ? "text-primary" : "",
        )}
      >
        <Icon
          strokeWidth={active ? 2.6 : 2}
          className="h-6 w-6 transition-transform duration-150 group-active:scale-92 motion-reduce:transition-none"
          aria-hidden="true"
        />
        {badge}
      </span>
      <span className="whitespace-nowrap">{label}</span>
    </>
  );

  if (as === "button") {
    return (
      <li>
        <button
          type="button"
          onClick={onClick}
          className={cn("w-full", className)}
          aria-current={active ? "true" : undefined}
          aria-label={ariaLabel}
        >
          {content}
        </button>
      </li>
    );
  }

  return (
    <li>
      <Link
        to={to ?? "/"}
        {...(search ? { search } : {})}
        className={className}
        aria-current={active ? "page" : undefined}
        aria-label={ariaLabel}
      >
        {content}
      </Link>
    </li>
  );
}
