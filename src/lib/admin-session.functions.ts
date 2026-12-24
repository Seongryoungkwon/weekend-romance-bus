import { createServerFn } from "@tanstack/react-start";
import { hasSecondFactor } from "@/lib/admin-access";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** 로그인한 계정이 관리자인지, 2단계 인증까지 마쳤는지 알려줍니다 (관리자 화면 진입 확인용). */
export const getMyAdminStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({ context }): Promise<{ isAdmin: boolean; email: string; secondFactor: boolean }> => {
      const { getAdminStatus } = await import("@/lib/admin-auth.server");
      return {
        ...(await getAdminStatus(context.userId)),
        secondFactor: hasSecondFactor(context.claims),
      };
    },
  );
