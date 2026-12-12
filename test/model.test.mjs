// EXIT DOOR tests — node --test
// Two kinds: arithmetic pinned on hand-checkable fixtures, and invariants that
// must hold on ANY real CoinGecko snapshot (so a refetch can never silently
// ship nonsense). No test hardcodes a market number: markets move, maths doesn't.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { auditToken, days, findings, summarize, tierOf, universe, usd } from "../src/model.mjs";
import { reportMarkdown, threadText } from "../src/report.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = (over = {}) => ({
  id: "x", symbol: "X", name: "Fixture", native: true, stablecoin: false, derivative: false,
  benchmark: false, platforms: ["solana"], marketCap: 10_000_000, volume24h: 100_000,
  fdv: 10_000_000, price: 1, spark7d: [1, 1.1, 1.05, 1.2], ...over,
});

test("the envelope maths, by hand", () => {
  const t = auditToken(fixture(), { participation: 0.1, horizonDays: 30, positionUsd: 10_000 });
  assert.equal(t.doorWidth, 0.01);              // $100k of $10M trades daily
  assert.equal(t.dailyExit, 10_000);            // 10% of that volume is yours
  assert.equal(t.exitCapacity, 300_000);        // x 30 days
  assert.equal(t.paperUsd, 9_700_000);
  assert.equal(t.paperPct, 0.97);
  assert.equal(t.daysToExitPosition, 1);
  assert.equal(t.daysToExitWholeCap, 1000);
  assert.equal(t.tier, "tradeable");
});

test("generous assumptions shrink paper, never below zero", () => {
  const liquid = auditToken(fixture({ volume24h: 5_000_000 }), { participation: 0.4, horizonDays: 180, positionUsd: 10_000 });
  assert.equal(liquid.paperUsd, 0);
  assert.equal(liquid.realizable, liquid.marketCap);
  const dead = auditToken(fixture({ volume24h: 0 }));
  assert.equal(dead.tier, "ghost");
  assert.equal(dead.paperPct, 1);
  assert.equal(dead.daysToExitPosition, Infinity);
  assert.equal(days(Infinity), "never");
});

test("tiers: ghost overrides width, boundaries are exact", () => {
  assert.equal(tierOf(0.5, 999), "ghost");      // tiny token, no real volume
  assert.equal(tierOf(0.05, 1e6), "wide");
  assert.equal(tierOf(0.0499, 1e6), "tradeable");
  assert.equal(tierOf(0.002, 1e6), "narrow");
  assert.equal(tierOf(0.0019, 1e6), "trapped");
});

test("score rewards width, volume and clean supply — in that order", () => {
  const base = auditToken(fixture());
  assert.ok(auditToken(fixture({ volume24h: 1_000_000 })).score > base.score);
  assert.ok(auditToken(fixture({ fdv: 60_000_000 })).score < base.score);
  assert.ok(base.score >= 0 && base.score <= 100);
  assert.equal(base.scoreParts.door + base.scoreParts.volume + base.scoreParts.dilution >= base.score - 2, true);
});

test("universe keeps stablecoins, derivatives, multichain and SOL out", () => {
  const rows = [
    fixture({ id: "keep" }), fixture({ id: "usdc-ish", stablecoin: true }),
    fixture({ id: "wrapped", derivative: true }), fixture({ id: "multi", native: false }),
    fixture({ id: "solana", benchmark: true }), fixture({ id: "nocap", marketCap: 0 }),
  ];
  assert.deepEqual(universe(rows).map((t) => t.id), ["keep"]);
  assert.deepEqual(universe(rows, { nativeOnly: false }).map((t) => t.id).sort(), ["keep", "multi"]);
});

test("formatters stay human", () => {
  assert.equal(usd(1_234_567_890), "$1.2B");
  assert.equal(usd(45_000), "$45.0k");
  assert.equal(usd(null), "—");
  assert.equal(days(0.5), "12h");
  assert.equal(days(730), "2.0y");
});

const snapshot = JSON.parse(await readFile(join(ROOT, "data", "snapshot.json"), "utf8"));
const opts = { participation: 0.1, horizonDays: 30, positionUsd: 10_000 };
const audited = universe(snapshot.tokens).map((t) => auditToken(t, opts));
const s = summarize(audited, opts);

test("real snapshot: provenance and scale", () => {
  assert.equal(snapshot.source, "CoinGecko API");
  assert.ok(snapshot.universe.withSolanaMint > 500, "Solana universe should be large");
  assert.ok(s.count > 200, `audited ${s.count} native tokens`);
  assert.ok(snapshot.tokens.some((t) => t.benchmark && t.marketCap > 0), "SOL benchmark present");
  assert.ok(audited.every((t) => t.mint), "every audited token carries its Solana mint");
  assert.ok(audited.every((t) => !t.stablecoin && t.native));
});

test("real snapshot: invariants a judge can check", () => {
  assert.ok(Math.abs(s.realizable + s.paperUsd - s.totalCap) < 1, "realizable + paper = cap");
  assert.equal(s.tiers.reduce((a, t) => a + t.count, 0), s.count, "tiers partition the universe");
  assert.ok(Math.abs(s.tiers.reduce((a, t) => a + t.cap, 0) - s.totalCap) < 1);
  assert.ok(s.paperPct > 0 && s.paperPct < 1);
  assert.ok(audited.every((t) => t.score >= 0 && t.score <= 100 && t.paperUsd >= 0 && t.doorWidth >= 0));
  // Monotonicity: more time or more participation can only open doors.
  const generous = summarize(universe(snapshot.tokens).map((t) => auditToken(t, { participation: 0.4, horizonDays: 180, positionUsd: 10_000 })));
  assert.ok(generous.paperPct <= s.paperPct);
});

test("report and thread are generated, attributed, and number-bearing", () => {
  const md = reportMarkdown({ snapshot, summary: s, audited, opts, benchmark: null });
  assert.match(md, /Data powered by CoinGecko/);
  assert.match(md, /What this cannot see/);
  assert.ok(md.includes(String(s.count)));
  assert.ok(findings(s, opts).length >= 6);
  assert.equal(threadText({ summary: s, opts }).split("---").length, 6);
  // (a real token is literally called "Infinity Gaming", hence the precision)
  assert.doesNotMatch(md, /\bNaN\b|undefined|\$Infinity|Infinity%|Infinityd\b/);
});

test("no secret can ride along in the snapshot", async () => {
  const raw = await readFile(join(ROOT, "data", "snapshot.json"), "utf8");
  assert.doesNotMatch(raw, /x-cg-(pro|demo)-api-key|COINGECKO_API_KEY\s*[:=]\s*"?[A-Za-z0-9]/);
});
