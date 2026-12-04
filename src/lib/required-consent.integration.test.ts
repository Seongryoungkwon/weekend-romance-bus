import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];

it.skipIf(!url || !key)("database refuses a reservation without both required consents", async () => {
  if (!url || !key) throw new Error("Missing test database credentials");
  const client = createClient(url, key, { auth: { persistSession: false } });
  const tour = crypto.randomUUID();
  const { error: tourError } = await client.from("tours").insert({
    id: tour, title: "필수 동의 검증", theme: "힐링", region: "가평",
    depart_date: "2099-12-12", meeting_place: "테스트역", price: 50000,
    total_seats: 40, remaining_seats: 40,
  });
  expect(tourError).toBeNull();
  const args = {
    p_tour_id: tour, p_name: "동의테스트", p_phone: "01077778888", p_headcount: 1,
    p_boarding_point: "테스트역", p_note: "", p_marketing_consent: false, p_seats: [],
    p_age_group: "30s", p_gender: "na", p_child_count: 0,
  };
  try {
    for (const [terms, privacy] of [[false, true], [true, false], [false, false]] as const) {
      const rejected = await client.rpc("create_reservation_with_consents", {
        ...args, p_terms_agreed: terms, p_privacy_agreed: privacy,
      });
      expect(rejected.error?.message).toContain("REQUIRED_CONSENT_MISSING");
    }
    const none = await client.from("reservations").select("id").eq("tour_id", tour);
    expect(none.data).toEqual([]);

    const before = Date.now();
    const created = await client.rpc("create_reservation_with_consents", {
      ...args, p_terms_agreed: true, p_privacy_agreed: true,
    });
    expect(created.error).toBeNull();
    const row = created.data as { policy_agreed_at: string | null; privacy_agreed_at: string | null };
    expect(row.policy_agreed_at).not.toBeNull();
    expect(row.privacy_agreed_at).toBe(row.policy_agreed_at);
    // DB 시간으로 찍힌 값이 지금과 크게 다르지 않아야 합니다.
    expect(Math.abs(new Date(row.policy_agreed_at as string).getTime() - before)).toBeLessThan(120_000);
  } finally {
    await client.from("reservation_seats").delete().eq("tour_id", tour);
    await client.from("reservations").delete().eq("tour_id", tour);
    await client.from("tours").delete().eq("id", tour);
  }
}, 30_000);
