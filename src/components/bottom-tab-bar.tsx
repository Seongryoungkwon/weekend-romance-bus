import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarCheck, Heart, Home, Search, User } from "lucide-react";
import { loadWishlist, subscribeWishlist } from "@/lib/wishlist";
import { WishlistSheet } from "@/components/wishlist-sheet";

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

  return (
    <>
      <nav
        aria-label="주요 메뉴"
        className="glass-surface fixed inset-x-3 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] z-50 rounded-3xl border shadow-lift md:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1">
          <TabItem to="/" active={isHome} icon={Home} label="홈" />
          <TabItem
            to="/tours"
            search={{ q: "", date: "", theme: "", price: "all" }}
            active={isTours && !pathname.includes("/tours/")}
            icon={Search}
            label="투어찾기"
          />

          <li className="relative flex justify-center">
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label={`찜한 투어 보기${wishlistCount > 0 ? ` (${wishlistCount}개)` : ""}`}
              className="warm-gradient absolute -top-7 flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full text-primary-foreground shadow-lift transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              <span className="text-[0.65rem] font-bold">찜</span>
              {wishlistCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[0.65rem] font-bold text-destructive-foreground shadow-soft"
                >
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </button>
          </li>

          <TabItem to="/lookup" active={isLookup} icon={CalendarCheck} label="예약조회" />
          <TabItem to="/mypage" active={isMypage} icon={User} label="마이페이지" />
        </ul>
      </nav>
      <WishlistSheet open={wishlistOpen} onOpenChange={setWishlistOpen} />
    </>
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
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span className="text-[0.65rem] font-medium">{label}</span>
      </Link>
    </li>
  );
}
