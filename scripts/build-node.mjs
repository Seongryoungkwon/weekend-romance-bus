import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { publicSettings } from "./standalone.mjs";

// Require explicit public values, even when the checkout contains a managed .env.
const config = publicSettings(process.env);
const env = {
  ...process.env,
  VITE_SUPABASE_URL: config.url,
  VITE_SUPABASE_PUBLISHABLE_KEY: config.key,
  VITE_TOSS_CLIENT_KEY: config.toss,
  VITE_GOOGLE_AUTH: "supabase",
  NITRO_PRESET: "node-server",
};
for (const name of [
  "SUPABASE_SERVICE_ROLE_KEY",
  "TOSS_SECRET_KEY",
  "KAKAO_REST_API_KEY",
  "LOVABLE_DB_MIGRATION_URL",
  "LOVABLE_CRON_SECRET",
  "LOVABLE_CRON_SECRET_PREVIOUS",
]) {
  delete env[name];
}
execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
  env,
  stdio: "inherit",
});
const nitro = JSON.parse(readFileSync(".output/nitro.json", "utf8"));
if (nitro.preset !== "node-server" || nitro.serverEntry !== "server/index.mjs") {
  throw new Error("Node 서버 빌드가 아닙니다. 현재 환경의 Nitro 프리셋을 확인하세요.");
}
for (const name of ["start.mjs", "standalone.mjs"])
  copyFileSync("scripts/" + name, ".output/" + name);
writeFileSync(
  ".output/site.json",
  JSON.stringify({ url: config.url, key: config.key, mode: config.mode }),
);
console.log("Node 배포 폴더 준비 완료 — .output (토스 " + config.mode + ")");
