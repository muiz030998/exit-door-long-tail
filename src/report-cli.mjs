// EXIT DOOR — print or save the audit without a browser.
//   node src/report-cli.mjs                          -> out/EXIT-DOOR-AUDIT.md + thread
//   node src/report-cli.mjs --participation 20 --days 90 --position 50000
//   node src/report-cli.mjs --stdout
// This is the newsletter/report half of the product: point cron at
// fetch-snapshot + build + report-cli and the weekly issue writes itself.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULTS, auditToken, summarize, universe } from "./model.mjs";
import { reportMarkdown, threadText } from "./report.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? Number(process.argv[i + 1]) : fallback;
};
const opts = {
  participation: arg("participation", DEFAULTS.participation * 100) / 100,
  horizonDays: arg("days", DEFAULTS.horizonDays),
  positionUsd: arg("position", DEFAULTS.positionUsd),
};

const snapshot = JSON.parse(await readFile(join(ROOT, "data", "snapshot.json"), "utf8"));
const audited = universe(snapshot.tokens).map((t) => auditToken(t, opts));
const summary = summarize(audited, opts);
const sol = snapshot.tokens.find((t) => t.benchmark);
const report = reportMarkdown({ snapshot, summary, audited, opts, benchmark: sol ? auditToken(sol, opts) : null });

if (process.argv.includes("--stdout")) {
  console.log(report);
} else {
  await mkdir(join(ROOT, "out"), { recursive: true });
  await writeFile(join(ROOT, "out", "EXIT-DOOR-AUDIT.md"), report);
  await writeFile(join(ROOT, "out", "thread.txt"), threadText({ summary, opts }) + "\n");
  console.log(
    `Audit written: out/EXIT-DOOR-AUDIT.md + out/thread.txt ` +
      `(${summary.count} tokens, ${(summary.paperPct * 100).toFixed(0)}% paper at ` +
      `${opts.participation * 100}%/${opts.horizonDays}d)`,
  );
}
