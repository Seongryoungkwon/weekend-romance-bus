import type { ErrorComponentProps } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { AlertTriangle, Compass, Home, RefreshCw } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteHeader, SiteFooter } from "@/components/site-header";
import { BottomTabBar } from "@/components/bottom-tab-bar";
import { Toaster } from "@/components/ui/sonner";
import { captureReferralFromUrl } from "@/lib/referral-link";
import { samplesEnabled } from "@/lib/sample-tours";
import { supabase } from "@/integrations/supabase/client";
import { consumeAuthReturnPath } from "@/lib/auth-return";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 text-xs font-semibold tracking-widest text-muted-foreground uppercase tabular-nums">
          ERROR 404
        </p>
        <h1 className="mt-1.5 text-2xl font-bold text-foreground">
          요청하신 페이지를 찾을 수 없어요
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          주소가 변경되었거나 종료된 안내 링크일 수 있습니다. 홈이나 전체 투어 목록에서 일정을
          확인해 주세요.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            to="/"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/92"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            홈으로 이동
          </Link>
          <Link
            to="/tours"
            search={{ q: "", date: "", theme: "", price: "all" }}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            전체 투어 보기
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-tight text-foreground">
          화면을 불러오는 중 문제가 발생했어요
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          일시적인 통신 지연일 수 있습니다. 새로고침하거나 잠시 후 다시 시도해 주세요.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/92"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            다시 시도
          </button>
          <a
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-input bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
          >
            홈으로 이동
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "재미로여행 — 주말 당일버스투어" },
      {
        name: "description",
        content: "주말 하루, 버스 타고 떠나는 근교 당일치기 테마투어 예약 서비스",
      },
      { name: "author", content: "재미로여행" },
      { property: "og:title", content: "재미로여행 — 주말 당일버스투어" },
      {
        property: "og:description",
        content: "주말 하루, 버스 타고 떠나는 근교 당일치기 테마투어 예약 서비스",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "재미로여행" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#ffffff" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "재미로여행" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "application-name", content: "재미로여행" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://cdn.jsdelivr.net", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css",
        crossOrigin: "anonymous",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.json" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const completeAuthReturn = () => {
      if (!active) return;
      const to = consumeAuthReturnPath();
      if (to) void router.navigate({ to, replace: true });
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
      if (event === "SIGNED_IN") completeAuthReturn();
    });

    // 전체 페이지 OAuth에서 세션 복원이 리스너 등록보다 먼저 끝난 경우도 처리합니다.
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) completeAuthReturn();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);

  // 친구 초대 링크(?ref=...)로 들어온 경우 초대 코드를 기억해 둡니다.
  useEffect(() => {
    captureReferralFromUrl();
  }, []);

  // 서버가 만든 화면에는 샘플이 없으므로, 미리보기에서는 열린 뒤 투어를 다시 불러옵니다.
  useEffect(() => {
    if (!samplesEnabled()) return;
    for (const key of ["tours", "tour", "tour-rounds"])
      void queryClient.invalidateQueries({ queryKey: [key] });
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
        </main>
        <SiteFooter />
        {/* 하단 탭바에 가려지지 않도록 모바일에서 여백을 둡니다. */}
        <div className="h-24 lg:hidden" aria-hidden="true" />
      </div>
      <BottomTabBar />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
