import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * 관리자 전용 서버 함수 공용 가드: 로그인 토큰(JWT) 검증 + 관리자 허용 목록 확인.
 * 모든 관리자 서버 함수는 `.middleware([requireAdmin])`만 사용합니다.
 */
export const requireAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { assertAdminUser } = await import("@/lib/admin-auth.server");
    const admin = await assertAdminUser(context.userId);
    return next({ context: { adminEmail: admin.email } });
  });
