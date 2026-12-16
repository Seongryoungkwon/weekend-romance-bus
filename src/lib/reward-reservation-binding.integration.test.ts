import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";

const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];

// 혜택과 초대 링크의 주인은 전화번호가 아니라 결제 완료된 예약입니다.
it.skipIf(!url || !key)("invite links and rewards belong to a paid reservation, not to a phone number", async () => {
  if (!url || !key) throw new Error("Missing test database credentials");
  const client = createClient(url, key, { auth: { persistSession: false } });
  const tour = crypto.randomUUID();
  const make = (prefix: string) => {
    const id = crypto.randomUUID();
    return { id, number: `${prefix}${id.replaceAll("-", "").slice(0, 16).toUpperCase()}` };
  };
  const owner = make("NBTOWN");
  const samePhone = make("NBTSAM");
  const unpaid = make("NBTUNP");
  const invitee = make("NBTINV");
  const base = {
    tour_id: tour, headcount: 1, boarding_point: "테스트역", total_price: 50000,
    status: "pending" as const, payment_status: "unpaid",
  };
  const paid = { status: "confirmed" as const, payment_status: "paid" };
  const ownerPhone = "01070000001";
  const inviteePhone = "01070000002";

  const { error: tourError } = await client.from("tours").insert({
    id: tour, title: "예약 기준 혜택 검증", theme: "힐링", region: "가평",
    depart_date: "2099-12-13", meeting_place: "테스트역", price: 50000,
    total_seats: 40, remaining_seats: 40,
  });
  expect(tourError).toBeNull();
  try {
    const { error: insertError } = await client.from("reservations").insert([
      { ...base, ...paid, id: owner.id, reservation_number: owner.number, customer_name: "초대자", phone: ownerPhone },
      // 남의 번호를 적어 결제까지 마친 다른 예약
      { ...base, ...paid, id: samePhone.id, reservation_number: samePhone.number, customer_name: "사칭", phone: ownerPhone },
      { ...base, id: unpaid.id, reservation_number: unpaid.number, customer_name: "미결제", phone: "01070000003" },
      { ...base, id: invitee.id, reservation_number: invitee.number, customer_name: "친구", phone: inviteePhone },
    ]);
    expect(insertError).toBeNull();

    // 전화번호만으로는 초대 링크를 만들 수 없습니다.
    const legacy = await client.rpc("get_or_create_referral_code", { p_phone: ownerPhone, p_name: "초대자" });
    expect(legacy.error?.message).toContain("REFERRAL_LINK_REQUIRES_PAID_RESERVATION");
    // 결제하지 않은 예약도 초대 링크를 만들 수 없습니다.
    const unpaidLink = await client.rpc("get_or_create_referral_code_for_reservation", { p_reservation_number: unpaid.number });
    expect(unpaidLink.error?.message).toContain("REFERRAL_LINK_REQUIRES_PAID_RESERVATION");

    const link = await client.rpc("get_or_create_referral_code_for_reservation", { p_reservation_number: owner.number });
    expect(link.error).toBeNull();
    const again = await client.rpc("get_or_create_referral_code_for_reservation", { p_reservation_number: owner.number });
    expect(again.data).toBe(link.data);
    const other = await client.rpc("get_or_create_referral_code_for_reservation", { p_reservation_number: samePhone.number });
    expect(other.data).not.toBe(link.data);

    // 같은 번호를 쓴 예약은 초대받은 사람으로 인정되지 않습니다.
    await client.rpc("record_referral", { p_reservation_number: samePhone.number, p_code: link.data });
    await client.rpc("record_referral", { p_reservation_number: invitee.number, p_code: link.data });
    const recorded = await client.from("referrals")
      .select("referrer_reservation_number, invitee_reservation_number")
      .in("invitee_reservation_number", [samePhone.number, invitee.number]);
    expect(recorded.data).toEqual([
      { referrer_reservation_number: owner.number, invitee_reservation_number: invitee.number },
    ]);

    const codesOf = async () => (await client.from("reward_codes")
      .select("code, owner_reservation_number").eq("source_tour_id", tour)).data ?? [];

    // 초대받은 예약이 결제되기 전에는 발급되지 않습니다.
    await client.rpc("issue_invite_rewards", { p_amount: 5000, p_valid_days: 90 });
    expect(await codesOf()).toEqual([]);

    await client.from("reservations").update(paid).eq("id", invitee.id);
    await client.rpc("issue_invite_rewards", { p_amount: 5000, p_valid_days: 90 });
    const codes = await codesOf();
    expect(codes.map((c) => c.owner_reservation_number).sort()).toEqual([invitee.number, owner.number].sort());
    // 같은 번호를 적은 다른 예약에는 아무 혜택도 붙지 않습니다.
    expect(codes.some((c) => c.owner_reservation_number === samePhone.number)).toBe(false);
    // 코드는 접두어 뒤 무작위 12자입니다.
    for (const c of codes) expect(c.code).toMatch(/^NB(INVITE|WELCOME)[2-9A-Z]{12}$/);
  } finally {
    await client.from("reward_codes").delete().eq("source_tour_id", tour);
    await client.from("referrals").delete().in("invitee_reservation_number", [samePhone.number, invitee.number]);
    await client.from("referral_links").delete().in("reservation_number", [owner.number, samePhone.number, unpaid.number]);
    await client.from("reservations").delete().eq("tour_id", tour);
    await client.from("tours").delete().eq("id", tour);
  }
}, 30_000);
