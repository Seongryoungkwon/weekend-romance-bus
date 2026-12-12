import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sitemapPathForLocation, sitemapStaticPaths, sitemapXML } from "./sitemap";
import { sitemapResponse, tourSitemapEntries } from "./sitemap.server";

function testRouter(includeTours = true) {
  const root = createRootRoute({ staticData: { sitemap: false } });
  const index = createRoute({ getParentRoute: () => root, path: "/", staticData: { sitemap: true } });
  const tours = createRoute({ getParentRoute: () => root, path: "tours/$tourId", staticData: { sitemap: includeTours } });
  const admin = createRoute({ getParentRoute: () => root, path: "admin", staticData: { sitemap: "exclude-subtree" } });
  const adminChild = createRoute({ getParentRoute: () => admin, path: "catalog", staticData: { sitemap: true } });
  const payment = createRoute({ getParentRoute: () => root, path: "payment/$reservationNumber", staticData: { sitemap: false } });
  return createRouter({
    routeTree: root.addChildren([index, tours, admin.addChildren([adminChild]), payment]),
    history: createMemoryHistory(),
  });
}

function mockPublicClient(pages: (string[] | "error")[]) {
  const ranges: string[] = [];
  let calls = 0;
  const client = createClient<Database>("https://database.test", "test-public-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => {
      const url = new URL(String(input));
      expect(url.pathname).toBe("/rest/v1/tours");
      expect(url.searchParams.get("select")).toBe("id");
      expect(url.searchParams.get("order")).toBe("id.asc");
      ranges.push(`${url.searchParams.get("offset")}:${url.searchParams.get("limit")}`);
      const page = pages[calls++];
      if (page === "error") {
        return Response.json({ message: "simulated later-batch failure" }, { status: 403 });
      }
      if (!page) throw new Error("Unexpected extra query");
      return Response.json(page.map((id) => ({ id })));
    } },
  });
  return { client, ranges, calls: () => calls };
}

describe("사이트맵 공개 범위", () => {
  it("정적 공개 경로만 자동 포함하고 관리자 하위 경로와 결제·동적 패턴을 제외한다", () => {
    expect(sitemapStaticPaths(testRouter())).toEqual(["/"]);
  });
  it("검색 조건·외부 주소·잘못된 경로를 허용하지 않는다", () => {
    const router = testRouter();
    expect(sitemapPathForLocation(router, { pathname: "/", publicHref: "/?secret=123" }, "/")).toBeUndefined();
    expect(() => sitemapXML("https://jaemiro.kr", [{ path: "//other.test" }])).toThrow();
    expect(() => sitemapXML("https://jaemiro.kr", [{ path: "/../admin" }])).toThrow();
  });
  it("공개 도메인을 사용하고 중복을 제거하며 근거 없는 lastmod를 만들지 않는다", () => {
    const xml = sitemapXML("https://jaemiro.kr", [{ path: "/" }, { path: "/" }, { path: "/terms" }]);
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml).toContain("<loc>https://jaemiro.kr/terms</loc>");
    expect(xml).not.toContain("lastmod");
  });
});

describe("공개 투어 조회", () => {
  it("첫 페이지 제한 없이 고유 ID순으로 끝까지 조회한다", async () => {
    const mock = mockPublicClient([["a", "b"], ["c"], []]);
    const entries = await tourSitemapEntries(testRouter(), mock.client, 2);
    expect(entries).toEqual([{ path: "/tours/a" }, { path: "/tours/b" }, { path: "/tours/c" }]);
    expect(mock.ranges).toEqual(["0:2", "2:2", "3:2"]);
  });
  it("동적 페이지를 제외하면 해당 데이터를 조회하지 않는다", async () => {
    const mock = mockPublicClient([]);
    expect(await tourSitemapEntries(testRouter(false), mock.client)).toEqual([]);
    expect(mock.calls()).toBe(0);
  });
  it("뒤쪽 배치가 실패하면 부분 XML 대신 캐시하지 않는 503을 반환한다", async () => {
    const mock = mockPublicClient([["a"], "error"]);
    const response = await sitemapResponse(testRouter(), mock.client);
    expect(mock.calls()).toBe(2);
    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).not.toContain("<urlset");
  });
  it("공개 조회가 끝나야 XML 응답을 반환한다", async () => {
    const mock = mockPublicClient([["a"], []]);
    const response = await sitemapResponse(testRouter(), mock.client);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/xml");
    expect(await response.text()).toContain("<loc>https://jaemiro.kr/tours/a</loc>");
  });
});