import { supabase } from "@/integrations/supabase/client";

// The managed editor keeps the existing login flow. Self-hosted builds can use
// their own Supabase Google provider without depending on the Lovable proxy.
export async function startGoogleLogin() {
  const redirectTo = window.location.origin;
  const queryParams = { prompt: "select_account" };
  if (import.meta.env["VITE_GOOGLE_AUTH"] === "supabase") {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams },
    });
    return { redirected: Boolean(data.url && !error), error };
  }
  const { lovable } = await import("@/integrations/lovable");
  return lovable.auth.signInWithOAuth("google", {
    redirect_uri: redirectTo,
    extraParams: queryParams,
  });
}
