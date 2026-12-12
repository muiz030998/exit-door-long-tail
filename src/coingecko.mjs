// EXIT DOOR — CoinGecko API adapter (Node >= 18, standard library only).
//
// Three modes, chosen automatically from the environment:
//   keyless  no COINGECKO_API_KEY            -> https://api.coingecko.com/api/v3
//   demo     COINGECKO_API_KEY, plan=demo    -> https://api.coingecko.com/api/v3  (x-cg-demo-api-key)
//   pro      COINGECKO_API_KEY, plan=pro     -> https://pro-api.coingecko.com/api/v3 (x-cg-pro-api-key)
// The hackathon Analyst key is a Pro-plan key: set COINGECKO_PLAN=pro.
// The key is read from the environment only. It is never logged, never written
// to the snapshot, and never committed (see .gitignore / .env.example).

const KEY = process.env.COINGECKO_API_KEY || "";
const PLAN = (process.env.COINGECKO_PLAN || (KEY ? "pro" : "keyless")).toLowerCase();

export const MODE = !KEY ? "keyless" : PLAN === "demo" ? "demo" : "pro";
const BASE =
  MODE === "pro"
    ? "https://pro-api.coingecko.com/api/v3"
    : "https://api.coingecko.com/api/v3";

// Polite pacing. Keyless CoinGecko allows only a handful of calls per minute,
// so we stay well under it; a key raises the ceiling but we still cache hard.
const MIN_GAP_MS = MODE === "keyless" ? 13000 : MODE === "demo" ? 2500 : 350;
let lastCall = 0;
export const calls = [];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function cg(path, params = {}, { retries = 3 } = {}) {
  const qs = new URLSearchParams(params).toString();
  const url = `${BASE}${path}${qs ? `?${qs}` : ""}`;
  const headers = { accept: "application/json", "user-agent": "exit-door/1.0 (hackathon analytics; cached snapshot)" };
  if (MODE === "pro") headers["x-cg-pro-api-key"] = KEY;
  if (MODE === "demo") headers["x-cg-demo-api-key"] = KEY;

  for (let attempt = 0; ; attempt++) {
    const wait = lastCall + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    const t0 = Date.now();
    let res;
    try {
      res = await fetch(url, { headers });
    } catch (err) {
      if (attempt >= retries) throw new Error(`CoinGecko ${path}: network error ${err.message}`);
      await sleep(5000 * (attempt + 1));
      continue;
    }
    calls.push({ path, status: res.status, ms: Date.now() - t0, at: new Date().toISOString() });
    if (res.status === 429) {
      // Respect the rate limit instead of hammering: back off, then give up loudly.
      const retryAfter = Number(res.headers.get("retry-after")) || 60;
      if (attempt >= retries) throw new Error(`CoinGecko ${path}: rate limited (429) after ${attempt + 1} attempts`);
      console.error(`  429 on ${path} — waiting ${retryAfter}s`);
      await sleep(retryAfter * 1000);
      continue;
    }
    if (!res.ok) {
      const body = (await res.text()).slice(0, 300);
      throw new Error(`CoinGecko ${path}: HTTP ${res.status} ${body}`);
    }
    return res.json();
  }
}

// --- Endpoints used by EXIT DOOR -------------------------------------------
// 1. The full coin list with contract addresses. This is how the Solana
//    universe is defined honestly: a token counts as Solana-native only if
//    Solana is its single listed platform, so global stablecoin / multichain
//    market caps never leak into the long-tail numbers.
export const coinListWithPlatforms = () => cg("/coins/list", { include_platform: "true" });

// 2. Market rows (price, market cap, FDV, 24h volume, ATH, supply, 7d sparkline).
export const marketsByIds = (ids) =>
  cg("/coins/markets", {
    vs_currency: "usd",
    ids: ids.join(","),
    order: "market_cap_desc",
    per_page: "250",
    page: "1",
    sparkline: "true",
    price_change_percentage: "24h,7d,30d",
  });

// 3. Stablecoin ids, so dollar-pegged tokens can be excluded by CoinGecko's
//    own classification rather than by a hand-written denylist.
export const stablecoinMarkets = () =>
  cg("/coins/markets", {
    vs_currency: "usd",
    category: "stablecoins",
    order: "market_cap_desc",
    per_page: "250",
    page: "1",
    sparkline: "false",
  });

// 4. KEY-ONLY enrichment (Analyst plan): real DEX pool liquidity for a Solana
//    mint, via /onchain/networks/{network}/tokens/{token_address}/pools.
//    Documented at https://docs.coingecko.com/reference/onchain-pools-overview
//    Without a key this returns null and the audit runs on spot volume alone;
//    the dashboard says so on screen rather than pretending.
export async function solanaTokenPools(mint) {
  if (MODE === "keyless") return null;
  return cg(`/onchain/networks/solana/tokens/${mint}/pools`, { page: "1" });
}
