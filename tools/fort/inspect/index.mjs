#!/usr/bin/env node
/* Fort Inspector — One-command CLI entry point (Part 1, Checks 1–4).
   Works directly with `node tools/fort/inspect/index.mjs` on Node 18, 20, and 22+
   (auto-bootstraps the local ESM loader on Node 18 when needed).

   Usage:
     node tools/fort/inspect/index.mjs
     node tools/fort/inspect/index.mjs --checks=1-4 --out=/tmp/report.json
     node tools/fort/inspect/index.mjs --types=cottage,healer --levels=1,2
     node tools/fort/inspect/index.mjs --update-baseline
     node tools/fort/inspect/index.mjs --check-baseline */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  try {
    const { runCli } = await import("./runner.mjs");
    const code = runCli(process.argv.slice(2));
    if (code) process.exit(code);
  } catch (err) {
    /* On Node 18, pillars/mythos/fort/js/*.js lacks "type":"module" so re-exec once with local ESM loader */
    if (!process.env.FORT_INSPECT_BOOTSTRAPPED && err && /CommonJS module|ERR_REQUIRE_ESM|Unexpected token 'export'/.test(String(err.message || err))) {
      const loaderUrl = pathToFileURL(path.join(__dirname, "esm-loader.mjs")).href;
      const res = spawnSync(
        process.execPath,
        ["--experimental-loader", loaderUrl, __filename, ...process.argv.slice(2)],
        {
          stdio: "inherit",
          env: { ...process.env, FORT_INSPECT_BOOTSTRAPPED: "1", NODE_NO_WARNINGS: "1" },
        }
      );
      process.exit(res.status ?? 1);
    }
    throw err;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
