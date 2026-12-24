function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error("필수 설정을 확인하세요 — " + name);
  return value;
}

export function publicSettings(env) {
  const url = required(env, "VITE_SUPABASE_URL");
  const endpoint = new URL(url);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname);
  if (
    url !== endpoint.origin ||
    (endpoint.protocol !== "https:" && !(local && endpoint.protocol === "http:"))
  ) {
    throw new Error("VITE_SUPABASE_URL에는 경로 없이 HTTPS 주소를 설정하세요.");
  }
  const key = required(env, "VITE_SUPABASE_PUBLISHABLE_KEY");
  let anon = false;
  if (key.split(".").length === 3) {
    try {
      anon = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role === "anon";
    } catch {
      // Only publishable keys or legacy anon keys belong in the browser bundle.
    }
  }
  if (!anon && !/^sb_publishable_[\w-]+$/.test(key)) {
    throw new Error("브라우저용 Supabase 공개 키가 필요합니다.");
  }
  const toss = required(env, "VITE_TOSS_CLIENT_KEY");
  if (!/^(test|live)_(gck|ck)_[\w-]+$/.test(toss)) {
    throw new Error("브라우저용 토스 클라이언트 키가 필요합니다.");
  }
  return { url, key, toss, mode: toss.split("_")[0] };
}

export function serverSettings(config, env) {
  required(env, "SUPABASE_SERVICE_ROLE_KEY");
  if (
    (env.SUPABASE_URL && env.SUPABASE_URL !== config.url) ||
    (env.SUPABASE_PUBLISHABLE_KEY && env.SUPABASE_PUBLISHABLE_KEY !== config.key)
  ) {
    throw new Error("서버와 브라우저의 Supabase 설정이 일치하지 않습니다.");
  }
  if (env.SUPABASE_SERVICE_ROLE_KEY === config.key) throw new Error("서버 전용 키가 필요합니다.");
  if (config.mode === "live" || env.TOSS_SECRET_KEY) {
    const secret = required(env, "TOSS_SECRET_KEY");
    if (!secret.startsWith(config.mode + "_"))
      throw new Error("토스 테스트·실결제 키 조합을 확인하세요.");
  }
  return { SUPABASE_URL: config.url, SUPABASE_PUBLISHABLE_KEY: config.key };
}
