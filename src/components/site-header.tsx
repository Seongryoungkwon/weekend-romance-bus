import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bus, Heart, User } from "lucide-react";
import { BUSINESS, contactPhone, ftcBusinessInfoUrl, mailOrderLabel } from "@/lib/business-info";
import { loadWishlist, subscribeWishlist } from "@/lib/wishlist";
import { WishlistSheet } from "@/components/wishlist-sheet";
import { cn } from "@/lib/utils";

const supportPhone = contactPhone();

const baseLink =
  "inline-flex h-11 cursor-pointer items-center rounded-full px-3 text-base font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-secondary lg:px-4";
const navLinkActive = "bg-accent text-primary";

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isHome = pathname === "/";
  const hasGroupActions = pathname === "/club" || pathname === "/groups";
  const navLink = cn(baseLink, hasGroupActions && "md:max-lg:px-2 md:max-lg:text-sm");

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
        {/* 메인 내비게이션 바 */}
        <div
          className={cn(
            "mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 transition-[height] duration-200 motion-reduce:transition-none md:h-18 md:gap-6 lg:gap-10",
            hasGroupActions && "md:max-lg:gap-3",
            compact ? "h-13" : "h-15",
          )}
        >
          <Link to="/" className="flex min-h-11 shrink-0 items-center gap-2.5">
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
            <span
              className={cn(
                "origin-left font-bold tracking-tight whitespace-nowrap text-foreground transition-[font-size,transform] duration-200 motion-reduce:transition-none md:text-xl",
                hasGroupActions && "md:max-lg:text-lg",
                compact ? "scale-[0.97] text-base md:scale-100" : "scale-100 text-lg",
              )}
            >
              재미로여행
            </span>
          </Link>

          {/* 모바일 상단 우측: 예약조회 + 찜한 투어 시트 바로 열기 (44px 터치 영역) */}
          <div className="flex items-center gap-1 md:hidden">
            <Link
              to="/lookup"
              className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              예약조회
            </Link>
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label={`찜한 투어 보기${wishlistCount > 0 ? ` (${wishlistCount}개)` : ""}`}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
            >
              <Heart
                className={cn("h-4 w-4", wishlistCount > 0 && "fill-destructive text-destructive")}
                aria-hidden="true"
              />
              <span>찜</span>
              {wishlistCount > 0 && (
                <span className="text-xs font-bold text-destructive tabular-nums">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </button>
          </div>

          {/* 데스크톱 내비게이션 */}
          <nav
            className="hidden flex-1 items-center justify-between md:flex"
            aria-label="주요 메뉴"
          >
            <div className="flex items-center gap-1">
              <Link
                to="/tours"
                search={{ q: "", date: "", theme: "", price: "all" }}
                className={navLink}
                activeOptions={{ includeSearch: false }}
                activeProps={{ className: navLinkActive }}
              >
                투어 찾기
              </Link>
              <Link to="/groups" className={navLink} activeProps={{ className: navLinkActive }}>
                모임여행
              </Link>
              <Link to="/club" className={navLink} activeProps={{ className: navLinkActive }}>
                재미로클럽
              </Link>
            </div>
            <div className={cn("flex items-center gap-1", !hasGroupActions && "-mr-3 lg:-mr-4")}>
              <Link to="/lookup" className={navLink} activeProps={{ className: navLinkActive }}>
                예약 조회
              </Link>
              <button
                type="button"
                onClick={() => setWishlistOpen(true)}
                aria-label={`찜한 투어 보기${wishlistCount > 0 ? ` (${wishlistCount}개)` : ""}`}
                className={cn(navLink, "gap-1.5")}
              >
                <Heart
                  className={cn(
                    "h-4.5 w-4.5",
                    wishlistCount > 0 && "fill-destructive text-destructive",
                  )}
                  aria-hidden="true"
                />
                찜
                {wishlistCount > 0 && (
                  <span className="text-sm font-bold text-destructive tabular-nums">
                    {wishlistCount > 99 ? "99+" : wishlistCount}
                  </span>
                )}
              </button>
              <Link
                to="/mypage"
                className={cn(navLink, "gap-1.5")}
                activeProps={{ className: navLinkActive }}
              >
                <User className="h-4.5 w-4.5" aria-hidden="true" />
                마이페이지
              </Link>
              <div id="group-account-slot" className="ml-1 border-l pl-2 empty:hidden" />
            </div>
          </nav>
        </div>
      </header>
      <WishlistSheet open={wishlistOpen} onOpenChange={setWishlistOpen} />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-border bg-sand text-foreground md:mt-20">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1.2fr]">
          <div>
            <div className="flex items-center gap-2">
              <span className="brand-gradient flex h-8 w-8 items-center justify-center rounded-lg text-primary-foreground">
                <Bus className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight">재미로여행</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed break-keep text-foreground/75">
              소모임 합승 투어·소셜트립·단체 프라이빗 맞춤 버스부터 상시 모임 관리 공간
              재미로클럽까지 함께하는 당일 여행 서비스입니다.
            </p>
          </div>

          <div className="hidden md:block">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              바로가기
            </p>
            <ul className="mt-2 space-y-0.5 text-sm text-foreground/80">
              <li>
                <Link
                  to="/tours"
                  search={{ q: "", date: "", theme: "", price: "all" }}
                  className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
                >
                  주말 투어 전체보기
                </Link>
              </li>
              <li>
                <Link
                  to="/groups"
                  search={{}}
                  className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
                >
                  모임여행 소개
                </Link>
              </li>
              <li>
                <Link
                  to="/club"
                  search={{}}
                  className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
                >
                  재미로클럽 · 상시 모임 장부
                </Link>
              </li>
              <li>
                <Link
                  to="/status"
                  search={{ rnum: "" }}
                  className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
                >
                  투어 출발상태 실시간 조회
                </Link>
              </li>
              <li>
                <Link
                  to="/lookup"
                  className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
                >
                  비회원 예약 조회 · 취소
                </Link>
              </li>
              <li>
                <Link
                  to="/mypage"
                  className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
                >
                  마이페이지 · 재참여 혜택
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              고객 문의
            </p>
            {supportPhone && (
              <a
                href={`tel:${supportPhone}`}
                className="mt-2 inline-flex min-h-11 items-center text-xl font-bold tracking-tight text-foreground tabular-nums"
              >
                {supportPhone}
              </a>
            )}
            <a
              href={`mailto:${BUSINESS.email}`}
              className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold break-all text-foreground underline underline-offset-4 hover:text-primary"
            >
              {BUSINESS.email}
            </a>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              출발 3일 전 17시까지 취소하면 전액 환불해 드립니다.
            </p>
          </div>
        </div>

        <nav
          aria-label="약관 및 정책"
          className="mt-8 flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-4 text-sm text-foreground/80"
        >
          <Link
            to="/terms"
            className="inline-flex min-h-11 items-center transition-colors hover:text-primary"
          >
            이용약관
          </Link>
          <Link
            to="/privacy"
            className="inline-flex min-h-11 items-center font-bold text-foreground hover:underline"
          >
            개인정보처리방침
          </Link>
          <Link
            to="/refund"
            className="inline-flex min-h-11 items-center transition-colors hover:text-primary"
          >
            취소·환불 규정
          </Link>
        </nav>

        <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-xs leading-relaxed break-keep text-muted-foreground sm:grid-cols-2">
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-muted-foreground">상호</dt>
            <dd>
              {BUSINESS.companyName} ({BUSINESS.companyNameEn})
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-muted-foreground">대표자</dt>
            <dd>{BUSINESS.representative}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-muted-foreground">사업자등록번호</dt>
            <dd className="tabular-nums">
              {BUSINESS.businessNumber}{" "}
              <a
                href={ftcBusinessInfoUrl()}
                target="_blank"
                rel="noreferrer"
                className="inline-block py-0.5 whitespace-nowrap underline underline-offset-2 hover:text-primary"
              >
                사업자정보 확인
              </a>
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-muted-foreground">통신판매업</dt>
            <dd>{mailOrderLabel()}</dd>
          </div>
          <div className="flex gap-1.5 sm:col-span-2">
            <dt className="shrink-0 text-muted-foreground">관광사업 등록</dt>
            <dd>
              {BUSINESS.tourismLicense} ({BUSINESS.tourismLicenseIssuer})
            </dd>
          </div>
          <div className="flex gap-1.5 sm:col-span-2">
            <dt className="shrink-0 text-muted-foreground">주소</dt>
            <dd>{BUSINESS.address}</dd>
          </div>
          <div className="flex gap-1.5 sm:col-span-2">
            <dt className="shrink-0 text-muted-foreground">호스팅 제공</dt>
            <dd>{BUSINESS.hostingProvider}</dd>
          </div>
        </dl>

        <p className="mt-6 border-t border-border pt-5 text-xs text-muted-foreground">
          © {new Date().getFullYear()} 재미로여행
        </p>
      </div>
    </footer>
  );
}
