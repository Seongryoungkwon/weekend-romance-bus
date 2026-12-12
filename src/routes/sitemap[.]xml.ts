import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) {
          return new Response("사이트맵 조회 설정을 확인해 주세요.", {
            status: 503, headers: { "Cache-Control": "no-store" },
          });
        }
        const { createClient } = await import("@supabase/supabase-js");
        const { sitemapResponse } = await import("@/lib/sitemap.server");
        const publicClient = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
              headers.delete("Authorization");
            }
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        return sitemapResponse(await getRouterInstance(), publicClient);
      },
    },
  },
});