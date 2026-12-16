import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];

it.skipIf(!url || !key)("database rejects another customer's reward and accepts booker/traveler numbers", async () => {
  if (!url || !key) throw new Error("Missing test database credentials");
  const client = createClient(url, key, { auth: { persistSession: false } });
  const id = crypto.randomUUID();
  const number = `NBTEST${id.replaceAll("-", "").slice(0, 16).toUpperCase()}`;
  const code = `NBTEST${id.replaceAll("-", "").slice(0, 20).toUpperCase()}`;
  const tour = crypto.randomUUID();
  const { error: tourError } = await client.from("tours").insert({
    id: tour, title: "할인 소유자 검증", theme: "힐링", region: "가평",
    depart_date: "2099-12-12", meeting_place: "테스트역", price: 50000,
    total_seats: 40, remaining_seats: 40,
  });
  expect(tourError).toBeNull();
  const { error: insertError } = await client.from("reservations").insert({
    id, tour_id: tour, reservation_number: number, customer_name: "테스트",
    phone: "010-3333-4444", traveler_phone: "010-5555-6666",
    headcount: 1, boarding_point: "테스트역", total_price: 50000,
  });
  expect(insertError).toBeNull();
  // 할인코드는 결제 완료된 근거 예약이 있어야 쓸 수 있습니다.
  const sourceId = crypto.randomUUID();
  const source = `NBSRC${sourceId.replaceAll("-", "").slice(0, 16).toUpperCase()}`;
  const { error: sourceError } = await client.from("reservations").insert({
    id: sourceId, tour_id: tour, reservation_number: source, customer_name: "근거",
    phone: "010-3333-4444", headcount: 1, boarding_point: "테스트역", total_price: 50000,
    status: "confirmed", payment_status: "paid",
  });
  expect(sourceError).toBeNull();
  try {
    const { error: codeError } = await client.from("reward_codes").insert({
      code, source_reservation_number: source, owner_reservation_number: source, source_tour_id: tour,
      phone: "010 1111-2222", discount_percent: 10,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(codeError).toBeNull();
    const rejected = await client.rpc("apply_reward_code", { p_reservation_number: number, p_code: code });
    expect(rejected.error?.message).toContain("REWARD_CODE_OWNER_MISMATCH");
    const untouched = await client.from("reservations").select("total_price,discount_code").eq("id", id).single();
    expect(untouched.data).toEqual({ total_price: 50000, discount_code: "" });
    await client.from("reward_codes").update({ phone: "010 3333-4444" }).eq("code", code);
    const own = await client.rpc("apply_reward_code", { p_reservation_number: number, p_code: code });
    expect(own.error).toBeNull();
    expect(own.data.total_price).toBe(45000);
    await client.from("reservations").update({ discount_code: "", discount_amount: 0, total_price: 50000 }).eq("id", id);
    await client.from("reward_codes").update({ phone: "010 5555-6666" }).eq("code", code);
    const traveler = await client.rpc("apply_reward_code", { p_reservation_number: number, p_code: code });
    expect(traveler.error).toBeNull();
    expect(traveler.data.total_price).toBe(45000);

    // 근거 예약이 취소되면 결제 전 예약의 할인은 되돌려지고 코드는 더 쓸 수 없습니다.
    await client.from("reservations").update({ status: "cancelled" }).eq("id", sourceId);
    const reverted = await client.from("reservations").select("total_price,discount_code").eq("id", id).single();
    expect(reverted.data).toEqual({ total_price: 50000, discount_code: "" });
    const revoked = await client.rpc("apply_reward_code", { p_reservation_number: number, p_code: code });
    expect(revoked.error?.message).toMatch(/REWARD_CODE_(EXPIRED|REVOKED)/);
  } finally {
    await client.from("reward_codes").delete().eq("code", code);
    await client.from("reservations").delete().in("id", [id, sourceId]);
    await client.from("tours").delete().eq("id", tour);
  }
}, 30_000);
