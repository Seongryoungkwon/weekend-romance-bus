import type { AnyRouter } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  PUBLIC_SITE_ORIGIN,
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "./sitemap";

export const SITEMAP_BASE_URL = PUBLIC_SITE_ORIGIN;

export async function tourSitemapEntries(
  router: AnyRouter,
  publicClient: SupabaseClient<Database>,
  pageSize = 1000,
): Promise<SitemapEntry[]> {
  const routeId = "/tours/$tourId";
  if (!isSitemapRouteIncluded(router.routesById[routeId])) return [];
  const entries: SitemapEntry[] = [];
  // tourQuery exposes each existing tour's detail, including past trips with reviews.
  // Mirror that public source, without availability filters or customer data.
  for (let offset = 0; ;) {
    const { data, error } = await publicClient
      .from("tours")
      .select("id")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error || !data) throw new Error("공개 투어 목록을 조회하지 못했어요.");
    if (data.length === 0) break;
    for (const row of data) {
      const location = router.buildLocation({
        to: "/tours/$tourId",
        params: { tourId: row.id },
        search: () => ({}),
        hash: "",
      });
      const path = sitemapPathForLocation(router, location, routeId);
      if (path) entries.push({ path });
    }
    offset += data.length;
  }
  return entries;
}

export async function sitemapResponse(
  router: AnyRouter,
  publicClient: SupabaseClient<Database>,
): Promise<Response> {
  try {
    const entries = sitemapStaticPaths(router).map((path) => ({ path }));
    entries.push(...(await tourSitemapEntries(router, publicClient)));
    if (entries.length === 0) {
      return new Response("공개 페이지가 없어요.", {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return new Response(sitemapXML(SITEMAP_BASE_URL, entries), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    // Never publish a successful but partial sitemap after a later-page failure.
    return new Response("사이트맵을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
