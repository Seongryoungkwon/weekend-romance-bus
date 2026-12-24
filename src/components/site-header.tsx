import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bus, Heart, Mail, Phone, ShieldCheck } from "lucide-react";
import { BUSINESS, contactPhone, ftcBusinessInfoUrl, mailOrderLabel } from "@/lib/business-info";
import { loadWishlist, subscribeWishlist } from "@/lib/wishlist";
import { WishlistSheet } from "@/components/wishlist-sheet";
import { cn } from "@/lib/utils";

const supportPhone = contactPhone();

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isHome = pathname === "/";
  const [compact, setCompact] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const sync = () => setWishlistCount(loadWishlist().length);
    sync();
    return subscribeWishlist(sync);
  }, []);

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
    <>
      <header
        className={cn(
          "z-40 border-b border-border/85 bg-card/95 backdrop-blur-xl md:sticky md:top-0 md:block",
          isHome ? "sticky top-0 block" : "hidden md:block",
        )}
      >
        {/* 엔터프라이즈 상단 안내 바 (데스크톱) */}
        <div className="hidden border-b border-navy-foreground/10 bg-navy text-navy-foreground/85 md:block">
          <div className="mx-auto flex h-8 w-full max-w-6xl items-center justify-between px-4 text-xs">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-medium text-navy-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                토스페이먼츠 안전결제 · 최소인원 미달 시 100% 전액 환불
              </span>
            </div>
            <div className="flex items-center gap-4 tabular-nums">
              {supportPhone ? (
                <a
                  href={`tel:${supportPhone}`}
                  className="inline-flex items-center gap-1 text-navy-foreground/75 hover:text-navy-foreground"
                >
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  고객센터 {supportPhone}
                </a>
              ) : (
                <a
                  href={`mailto:${BUSINESS.email}`}
                  className="inline-flex items-center gap-1 text-navy-foreground/75 hover:text-navy-foreground"
                >
                  <Mail className="h-3 w-3" aria-hidden="true" />
                  문의 {BUSINESS.email}
                </a>
              )}
              <span className="h-3 w-px bg-navy-foreground/20" aria-hidden="true" />
              <Link
                to="/admin"
                className="text-navy-foreground/75 transition-colors hover:text-navy-foreground"
              >
                운영 콘솔
              </Link>
            </div>
          </div>
        </div>

        {/* 메인 내비게이션 바 */}
        <div
          className={cn(
            "mx-auto flex w-full max-w-6xl items-center justify-between px-4 transition-[height] duration-200 motion-reduce:transition-none md:h-15",
            compact ? "h-12" : "h-15",
          )}
        >
          <Link to="/" className="flex items-center gap-2.5">
            <span
              className={cn(
                "brand-gradient flex shrink-0 items-center justify-center rounded-lg text-primary-foreground shadow-2xs transition-[width,height] duration-200 motion-reduce:transition-none md:h-9 md:w-9",
                compact ? "h-8 w-8" : "h-9 w-9",
              )}
            >
              <Bus
                className={cn(
                  "transition-[width,height] duration-200 motion-reduce:transition-none md:h-4.5 md:w-4.5",
                  compact ? "h-4 w-4" : "h-4.5 w-4.5",
                )}
                aria-hidden="true"
              />
            </span>
            <div className="flex items-baseline gap-2">
              <span
                className={cn(
                  "origin-left font-bold tracking-tight text-foreground transition-[font-size,transform] duration-200 motion-reduce:transition-none md:text-lg",
                  compact ? "scale-[0.97] text-base md:scale-100" : "scale-100 text-lg",
                )}
              >
                재미로여행
              </span>
              <span className="hidden rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-accent-foreground uppercase sm:inline-block">
                TOUR DESK
              </span>
            </div>
          </Link>

          {/* 모바일 홈 우측 빠른 출발조회 링크 */}
          <div className="flex items-center gap-1.5 md:hidden">
            <Link
              to="/groups"
              className="rounded-md bg-accent px-2 py-1.5 text-xs font-bold text-primary"
            >
              모임 여행
            </Link>
            <Link
              to="/status"
              search={{ rnum: "" }}
              className="rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              출발상태 확인
            </Link>
          </div>

          {/* 데스크톱 내비게이션 */}
          <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="데스크톱 메뉴">
            <Link
              to="/groups"
              className="rounded-lg bg-accent px-3 py-1.5 font-semibold text-primary"
            >
              모임 여행
            </Link>
            <Link
              to="/"
              activeOptions={{ exact: true }}
              className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{
                className: "rounded-lg px-3 py-1.5 bg-accent text-accent-foreground font-semibold",
              }}
            >
              홈
            </Link>
            <Link
              to="/tours"
              search={{ q: "", date: "", theme: "", price: "all" }}
              className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{
                className: "rounded-lg px-3 py-1.5 bg-accent text-accent-foreground font-semibold",
              }}
            >
              투어 전체보기
            </Link>
            <Link
              to="/status"
              search={{ rnum: "" }}
              className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{
                className: "rounded-lg px-3 py-1.5 bg-accent text-accent-foreground font-semibold",
              }}
            >
              출발상태 조회
            </Link>
            <Link
              to="/lookup"
              className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{
                className: "rounded-lg px-3 py-1.5 bg-accent text-accent-foreground font-semibold",
              }}
            >
              예약조회 · 취소
            </Link>
            <Link
              to="/mypage"
              className="rounded-lg px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              activeProps={{
                className: "rounded-lg px-3 py-1.5 bg-accent text-accent-foreground font-semibold",
              }}
            >
              마이페이지
            </Link>

            <span className="mx-1.5 h-4 w-px bg-border" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label={`찜한 투어 보기${wishlistCount > 0 ? ` (${wishlistCount}개)` : ""}`}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <Heart
                className={cn(
                  "h-3.5 w-3.5",
                  wishlistCount > 0 ? "fill-destructive text-destructive" : "text-muted-foreground",
                )}
                aria-hidden="true"
              />
              <span>찜</span>
              {wishlistCount > 0 && (
                <span className="rounded bg-primary px-1.5 py-0.5 text-[11px] font-bold text-primary-foreground tabular-nums">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>
      <WishlistSheet open={wishlistOpen} onOpenChange={setWishlistOpen} />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-navy text-navy-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-navy-foreground">
                <Bus className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight">재미로여행</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-navy-foreground/75">
              주말 하루, 자차 없이 떠나는 프리미엄 근교 당일치기 테마 버스투어. 실시간 잔여 좌석
              확인부터 안전한 전자결제까지 한 번에 예약하세요.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-navy-foreground/70">
              <span className="rounded border border-white/12 bg-white/5 px-2.5 py-1">
                실시간 좌석 배정 시스템
              </span>
              <span className="rounded border border-white/12 bg-white/5 px-2.5 py-1">
                최소출발 미달 100% 환불
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-navy-foreground/55 uppercase">
              바로가기
            </p>
            <ul className="mt-3 space-y-2 text-sm text-navy-foreground/80">
              <li>
                <Link
                  to="/tours"
                  search={{ q: "", date: "", theme: "", price: "all" }}
                  className="transition-colors hover:text-white"
                >
                  주말 투어 전체보기
                </Link>
              </li>
              <li>
                <Link
                  to="/status"
                  search={{ rnum: "" }}
                  className="transition-colors hover:text-white"
                >
                  투어 출발상태 실시간 조회
                </Link>
              </li>
              <li>
                <Link to="/lookup" className="transition-colors hover:text-white">
                  비회원 예약 조회 · 취소
                </Link>
              </li>
              <li>
                <Link to="/mypage" className="transition-colors hover:text-white">
                  마이페이지 · 재참여 혜택
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-navy-foreground/55 uppercase">
              고객 문의
            </p>
            {supportPhone && (
              <a
                href={`tel:${supportPhone}`}
                className="mt-2.5 block text-xl font-bold tracking-tight text-white tabular-nums"
              >
                {supportPhone}
              </a>
            )}
            <a
              href={`mailto:${BUSINESS.email}`}
              className="mt-2.5 block text-sm font-semibold break-all text-white hover:underline"
            >
              {BUSINESS.email}
            </a>
            <p className="mt-3 text-xs leading-relaxed text-navy-foreground/65">
              모든 결제는 토스페이먼츠 보안 결제망을 통해 안전하게 처리되며, 출발 3일 전까지 전액
              환불 규정이 적용됩니다.
            </p>
          </div>
        </div>

        <nav
          aria-label="약관 및 정책"
          className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-sm text-navy-foreground/80"
        >
          <Link to="/terms" className="transition-colors hover:text-white">
            이용약관
          </Link>
          <Link to="/privacy" className="font-bold text-white hover:underline">
            개인정보처리방침
          </Link>
          <Link to="/refund" className="transition-colors hover:text-white">
            취소·환불 규정
          </Link>
        </nav>

        <dl className="mt-5 grid gap-x-6 gap-y-1.5 text-xs leading-relaxed break-keep text-navy-foreground/65 sm:grid-cols-2">
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-navy-foreground/45">상호</dt>
            <dd>
              {BUSINESS.companyName} ({BUSINESS.companyNameEn})
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-navy-foreground/45">대표자</dt>
            <dd>{BUSINESS.representative}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-navy-foreground/45">사업자등록번호</dt>
            <dd className="tabular-nums">
              {BUSINESS.businessNumber}{" "}
              <a
                href={ftcBusinessInfoUrl()}
                target="_blank"
                rel="noreferrer"
                className="whitespace-nowrap underline underline-offset-2 hover:text-white"
              >
                사업자정보 확인
              </a>
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-navy-foreground/45">통신판매업</dt>
            <dd>{mailOrderLabel()}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-navy-foreground/45">관광사업 등록</dt>
            <dd>
              {BUSINESS.tourismLicense} ({BUSINESS.tourismLicenseIssuer})
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-navy-foreground/45">문의</dt>
            <dd className="break-all">
              <a href={`mailto:${BUSINESS.email}`} className="hover:text-white">
                {BUSINESS.email}
              </a>
            </dd>
          </div>
          <div className="flex gap-1.5 sm:col-span-2">
            <dt className="shrink-0 text-navy-foreground/45">주소</dt>
            <dd>{BUSINESS.address}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col justify-between gap-2 border-t border-white/10 pt-5 text-xs text-navy-foreground/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} 재미로여행. All rights reserved.</p>
          <p>안전한 여행 · 투명한 정산 · 정시 출발 원칙</p>
        </div>
      </div>
    </footer>
  );
}
