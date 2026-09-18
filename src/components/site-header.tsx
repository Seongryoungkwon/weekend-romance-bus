import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bus } from "lucide-react";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isHome = pathname === "/";
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    if (!isHome) {
      setCompact(false);
      return;
    }
    const sync = () => setCompact(window.scrollY > 44);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [isHome]);

  return (
    <header
      className={cn(
        "glass-surface border border-x-0 border-t-0 md:sticky md:top-0 md:z-40 md:flex",
        isHome ? "sticky top-0 z-40 flex" : "hidden md:flex",
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-6xl items-center justify-between px-4 transition-[height] duration-200 motion-reduce:transition-none md:h-16",
          compact ? "h-12" : "h-16",
        )}
      >
        <Link to="/" className="flex items-center gap-2">
          <span
            className={cn(
              "warm-gradient flex shrink-0 items-center justify-center rounded-full text-primary-foreground transition-[width,height] duration-200 motion-reduce:transition-none md:h-9 md:w-9",
              compact ? "h-8 w-8" : "h-10 w-10",
            )}
          >
            <Bus
              className={cn(
                "transition-[width,height] duration-200 motion-reduce:transition-none md:h-5 md:w-5",
                compact ? "h-4 w-4" : "h-5 w-5",
              )}
              aria-hidden="true"
            />
          </span>
          <span
            className={cn(
              "origin-left font-display font-normal [font-synthesis:none] transition-[font-size,transform] duration-200 motion-reduce:transition-none md:text-xl",
              compact ? "scale-[0.96] text-base md:scale-100" : "scale-100 text-2xl",
            )}
          >
            낭만버스
          </span>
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
