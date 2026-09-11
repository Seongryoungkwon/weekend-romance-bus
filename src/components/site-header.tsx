import { Link } from "@tanstack/react-router";
import { Bus } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="warm-gradient flex h-9 w-9 items-center justify-center rounded-full text-primary-foreground">
            <Bus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-bold">낭만버스</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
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
          예약 문의 1544-0000 · 평일 09:00-18:00 · 현재는 예약 접수만 가능하며 결제는 준비 중입니다.
        </p>
      </div>
    </footer>
  );
}
