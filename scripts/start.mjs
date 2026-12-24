import { readFileSync } from "node:fs";
import { serverSettings } from "./standalone.mjs";

const config = JSON.parse(readFileSync(new URL("./site.json", import.meta.url), "utf8"));
Object.assign(process.env, serverSettings(config, process.env));
await import("./server/index.mjs");
