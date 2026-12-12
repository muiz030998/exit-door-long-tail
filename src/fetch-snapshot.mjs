// EXIT DOOR — build one cached CoinGecko snapshot of the Solana long tail.
//
//   node src/fetch-snapshot.mjs            reuse cached raw responses
//   node src/fetch-snapshot.mjs --fresh    ignore the raw cache and refetch
//
// Every raw response is checkpointed under data/raw/ as it arrives, so a rate
// limit or a Ctrl-C never costs a second round of calls. The finished snapshot
// (data/snapshot.json) is what the dashboard, the report generator and the
// tests read — the whole product runs offline from it, and every number on
// screen can be traced back to a CoinGecko response in data/raw/.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MODE, calls, coinListWithPlatforms, marketsByIds, stablecoinMarkets } from "./coingecko.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data", "raw");
const FRESH = process.argv.includes("--fresh");
const CHUNK = 120; // ids per /coins/markets call (keeps the URL well inside limits)

await mkdir(RAW, { recursive: true });

async function cached(name, producer) {
  const file = join(RAW, `${name}.json`);
  if (!FRESH && existsSync(file)) {
    console.log(`  cache  ${name}`);
    return JSON.parse(await readFile(file, "utf8"));
  }
  console.log(`  fetch  ${name} …`);
  const data = await producer();
  await writeFile(file, JSON.stringify(data));
  return data;
}

console.log(`EXIT DOOR snapshot — CoinGecko mode: ${MODE}`);

// 1. Universe: every CoinGecko-listed coin that carries a Solana mint.
const list = await cached("coins-list", coinListWithPlatforms);
const solanaListed = list.filter((c) => c.platforms && c.platforms.solana);
console.log(`  CoinGecko coins: ${list.length} · with a Solana mint: ${solanaListed.length}`);

// 2. CoinGecko's own stablecoin classification (no hand-written denylist).
const stables = await cached("stablecoins", stablecoinMarkets);
const stableIds = new Set(stables.map((c) => c.id));

// 3. Market rows for the whole Solana universe, plus SOL itself as benchmark.
const ids = [...new Set([...solanaListed.map((c) => c.id), "solana"])].sort();
const rows = [];
for (let i = 0; i < ids.length; i += CHUNK) {
  const part = ids.slice(i, i + CHUNK);
  const n = String(i / CHUNK).padStart(2, "0");
  const got = await cached(`markets-${n}`, () => marketsByIds(part));
  rows.push(...got);
  console.log(`  markets ${n}: asked ${part.length}, CoinGecko returned ${got.length}`);
}

const byId = new Map(solanaListed.map((c) => [c.id, c]));
// Redeemable claims are excluded from the audit on purpose: a liquid-staking,
// LP or lending-receipt token can be redeemed against its underlying, so its
// traded volume wildly understates the real exit. Counting bnSOL or JLP as
// "trapped" would be the easiest way to make this product lie.
const DERIVATIVE =
  /\b(wrapped|bridged|staked|restaked|liquid staking|liquidity provider|wormhole|portal|synthetic|receipt|vault token|lp token|strategy token|usdc|usdt)\b|\blend\s+\S+$/i;
// Tested against name AND id: Sanctum Infinity hides its nature in the name and
// confesses it in the id (socean-staked-sol).
const isDerivative = (r) => DERIVATIVE.test(`${r.name || ""} ${(r.id || "").replace(/-/g, " ")}`);

const tokens = rows
  .filter((r) => r && r.id)
  .map((r) => {
    const listed = byId.get(r.id);
    const platforms = listed ? Object.keys(listed.platforms).filter((p) => listed.platforms[p]) : [];
    const spark = r.sparkline_in_7d?.price || [];
    return {
      id: r.id,
      symbol: (r.symbol || "").toUpperCase(),
      name: r.name,
      image: r.image || null,
      mint: listed?.platforms?.solana || null,
      platforms,
      // Solana-native = Solana is the only platform CoinGecko lists. This is
      // the single most important methodological choice in the product: it
      // keeps global USDT/USDC/multichain market caps out of "Solana" totals.
      native: platforms.length === 1 && platforms[0] === "solana",
      stablecoin: stableIds.has(r.id),
      derivative: isDerivative(r),
      benchmark: r.id === "solana",
      rank: r.market_cap_rank ?? null,
      price: r.current_price ?? null,
      marketCap: r.market_cap ?? null,
      fdv: r.fully_diluted_valuation ?? null,
      volume24h: r.total_volume ?? null,
      high24h: r.high_24h ?? null,
      low24h: r.low_24h ?? null,
      change24h: r.price_change_percentage_24h_in_currency ?? r.price_change_percentage_24h ?? null,
      change7d: r.price_change_percentage_7d_in_currency ?? null,
      change30d: r.price_change_percentage_30d_in_currency ?? null,
      ath: r.ath ?? null,
      athChangePct: r.ath_change_percentage ?? null,
      athDate: r.ath_date ?? null,
      circulating: r.circulating_supply ?? null,
      totalSupply: r.total_supply ?? null,
      maxSupply: r.max_supply ?? null,
      lastUpdated: r.last_updated ?? null,
      // 7d sparkline downsampled to ~6-hour points: enough shape, small file.
      spark7d: spark.filter((_, i) => i % 6 === 0 || i === spark.length - 1),
    };
  })
  .sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0));

const snapshot = {
  product: "EXIT DOOR — the Solana long-tail liquidity audit",
  source: "CoinGecko API",
  attribution: "Data powered by CoinGecko",
  fetchedAt: new Date().toISOString(),
  apiMode: MODE,
  endpoints: [
    "GET /coins/list?include_platform=true",
    "GET /coins/markets?category=stablecoins",
    "GET /coins/markets?ids=…&sparkline=true&price_change_percentage=24h,7d,30d",
  ],
  universe: {
    coingeckoCoins: list.length,
    withSolanaMint: solanaListed.length,
    marketRowsReturned: rows.length,
    tokensInSnapshot: tokens.length,
    solanaNative: tokens.filter((t) => t.native).length,
    stablecoinsFlagged: tokens.filter((t) => t.stablecoin).length,
    derivativesFlagged: tokens.filter((t) => t.derivative).length,
  },
  callsThisRun: calls,
  tokens,
};

await writeFile(join(ROOT, "data", "snapshot.json"), JSON.stringify(snapshot, null, 1));
console.log(
  `\nSnapshot written: ${tokens.length} tokens (${snapshot.universe.solanaNative} Solana-native), ` +
    `${calls.length} API calls this run, mode=${MODE}`,
);
