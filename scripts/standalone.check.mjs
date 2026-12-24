import { strict as assert } from "node:assert";
import { test } from "node:test";
import { publicSettings, serverSettings } from "./standalone.mjs";

const pub = {
  VITE_SUPABASE_URL: "https://example.test",
  VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  VITE_TOSS_CLIENT_KEY: "test_gck_example",
};
const runtime = { SUPABASE_SERVICE_ROLE_KEY: "runtime-only" };
const config = publicSettings(pub);

test("공개 빌드에 운영 서버 키가 포함되지 않는다", () => {
  assert.deepEqual(publicSettings({ ...pub, ...runtime }), config);
  assert.throws(() =>
    publicSettings({ ...pub, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_example" }),
  );
  assert.throws(() => publicSettings({ ...pub, VITE_TOSS_CLIENT_KEY: "test_sk_invalid" }));
});
test("기존 키는 anon 역할만 공개할 수 있다", () => {
  const legacy = (role) =>
    "header." + Buffer.from(JSON.stringify({ role })).toString("base64url") + ".test";
  assert.throws(() =>
    publicSettings({ ...pub, VITE_SUPABASE_PUBLISHABLE_KEY: legacy("service_role") }),
  );
  assert.equal(
    publicSettings({ ...pub, VITE_SUPABASE_PUBLISHABLE_KEY: legacy("anon") }).key,
    legacy("anon"),
  );
});
test("외부 HTTP와 경로가 붙은 주소를 차단하고 로컬 테스트를 허용한다", () => {
  for (const url of ["http://example.test", "https://example.test/path"]) {
    assert.throws(() => publicSettings({ ...pub, VITE_SUPABASE_URL: url }));
  }
  assert.equal(publicSettings({ ...pub, VITE_SUPABASE_URL: "http://127.0.0.1:5000" }).mode, "test");
});
test("실행 시 서버 전용 키와 빌드에 지정된 프로젝트를 확인한다", () => {
  assert.throws(() => serverSettings(config, {}));
  assert.throws(() => serverSettings(config, { SUPABASE_SERVICE_ROLE_KEY: config.key }));
  assert.throws(() => serverSettings(config, { ...runtime, SUPABASE_URL: "https://other.test" }));
  assert.throws(() => serverSettings(config, { ...runtime, SUPABASE_PUBLISHABLE_KEY: "another" }));
  assert.equal(serverSettings(config, runtime).SUPABASE_URL, config.url);
});
test("결제 키 모드가 다르거나 실결제 서버 키가 없으면 시작하지 않는다", () => {
  const live = publicSettings({ ...pub, VITE_TOSS_CLIENT_KEY: "live_gck_example" });
  assert.throws(() => serverSettings(live, runtime));
  assert.throws(() => serverSettings(live, { ...runtime, TOSS_SECRET_KEY: "test_gsk_example" }));
  assert.throws(() => serverSettings(config, { ...runtime, TOSS_SECRET_KEY: "live_gsk_example" }));
  assert.equal(
    serverSettings(live, { ...runtime, TOSS_SECRET_KEY: "live_gsk_example" }).SUPABASE_URL,
    live.url,
  );
});
