import { Link, useRouterState } from "@tanstack/react-router";
import { Bus } from "lucide-react";

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isHome = pathname === "/";

  return (
    <header className={`border-b border-border/70 bg-background/85 backdrop-blur md:sticky md:top-0 md:z-40 md:flex ${isHome ? "flex" : "hidden md:flex"} h-14 md:h-16`}>
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 md:h-16">
        <Link to="/" className="flex items-center gap-2">
          <span className="warm-gradient flex h-9 w-9 items-center justify-center rounded-full text-primary-foreground">
            <Bus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold">낭만버스</span>
        </Link>
        {/* 모바일에서는 하단 탭바가 같은 메뉴를 제공하므로 상단 링크를 숨깁니다. */}
        <nav className="hidden items-center gap-1 text-sm md:flex">
          <Link
            to="/tours"
            className="rounded-full px-3 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            activeProps={{ className: "rounded-full px-3 py-2 bg-secondary text-foreground font-medium" }}
          >
            투어 찾기
          </Link>
          <Link
            to="/lookup"
            className="rounded-full px-3 py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            activeProps={{ className: "rounded-full px-3 py-2 bg-secondary text-foreground font-medium" }}
          >
            예약조회
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border/70 bg-sand">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 text-sm text-muted-foreground">
        <p className="font-display text-base font-semibold text-foreground">낭만버스</p>
        <p className="mt-2">주말 하루, 버스 타고 떠나는 근교 당일치기 투어</p>
        <p className="mt-4 text-xs">
          예약 문의 1544-0000 · 평일 09:00-18:00 · 결제는 토스페이먼츠를 통해 안전하게 처리됩니다.
        </p>
      </div>
    </footer>
  );
}
