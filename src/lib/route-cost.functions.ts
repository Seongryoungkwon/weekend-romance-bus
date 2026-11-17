import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const schema = z.object({
  code: z.string().trim().min(4).max(100),
  places: z.array(z.string().trim().min(1).max(100)).min(2).max(7),
});

export type RouteCostResult =
  | { ok: true; oneWayKm: number; tollOneWay: number; legs: { name: string; resolved: string }[] }
  | { ok: false; error: string };

/** 카카오모빌리티 길찾기(대형차 기준)로 편도 거리·통행료 조회 */
export const calcBusRoute = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => schema.parse(d))
  .handler(async ({ data }): Promise<RouteCostResult> => {
    const expected = process.env["ADMIN_ACCESS_CODE"];
    if (!expected || data.code !== expected) return { ok: false, error: "관리자 접속 코드가 올바르지 않아요." };
    const key = process.env["KAKAO_REST_API_KEY"];
    if (!key) return { ok: false, error: "지도 서비스 키가 아직 설정되지 않았어요." };
    const headers = { Authorization: `KakaoAK ${key}` };
    try {
      const pts: { x: string; y: string; name: string; resolved: string }[] = [];
      for (const q of data.places) {
        const r = await fetch(`https://dapi.kakao.com/v2/local/search/keyword.json?size=1&query=${encodeURIComponent(q)}`, { headers });
        if (!r.ok) { console.error("kakao local", r.status, await r.text()); return { ok: false, error: "장소 검색에 실패했어요." }; }
        const j = (await r.json()) as { documents?: { x: string; y: string; place_name: string }[] };
        const d = j.documents?.[0];
        if (!d) return { ok: false, error: `"${q}" 장소를 찾지 못했어요. 더 정확히 적어 주세요.` };
        pts.push({ x: d.x, y: d.y, name: q, resolved: d.place_name });
      }
      const o = pts[0]!, dst = pts[pts.length - 1]!, way = pts.slice(1, -1);
      const u = new URL("https://apis-navi.kakaomobility.com/v1/directions");
      u.searchParams.set("origin", `${o.x},${o.y}`);
      u.searchParams.set("destination", `${dst.x},${dst.y}`);
      if (way.length) u.searchParams.set("waypoints", way.map((p) => `${p.x},${p.y}`).join("|"));
      u.searchParams.set("car_type", "3"); // 대형(버스)
      u.searchParams.set("summary", "true");
      const r = await fetch(u, { headers });
      if (!r.ok) { console.error("kakao navi", r.status, await r.text()); return { ok: false, error: "경로 계산에 실패했어요." }; }
      const j = (await r.json()) as { routes?: { result_code: number; result_msg: string; summary?: { distance: number; fare?: { toll?: number } } }[] };
      const route = j.routes?.[0];
      if (!route || route.result_code !== 0 || !route.summary) return { ok: false, error: "이 경로는 계산할 수 없어요." };
      return {
        ok: true,
        oneWayKm: Math.round(route.summary.distance / 100) / 10,
        tollOneWay: route.summary.fare?.toll ?? 0,
        legs: pts.map((p) => ({ name: p.name, resolved: p.resolved })),
      };
    } catch (e) {
      console.error(e);
      return { ok: false, error: "경로 계산 중 문제가 생겼어요." };
    }
  });
