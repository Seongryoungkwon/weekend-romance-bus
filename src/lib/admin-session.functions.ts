import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** 로그인한 계정이 관리자인지 알려줍니다 (관리자 화면 진입 확인용). */
export const getMyAdminStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ isAdmin: boolean; email: string }> => {
    const { getAdminStatus } = await import("@/lib/admin-auth.server");
    return getAdminStatus(context.userId);
  });
