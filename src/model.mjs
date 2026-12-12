// EXIT DOOR — the audit model. Pure functions, no I/O, no dependencies.
// This file is the single source of truth: the Node report generator and the
// tests import it directly, and src/build.mjs inlines it verbatim into the
// dashboard, so the number a judge sees on screen is the number the tests pin.
//
// The question: market cap is price x supply — a headline. How much of it
// could actually be sold? A seller who does not want to *be* the market can
// only take a slice of each day's volume. That slice (the participation rate)
// and a time horizon turn CoinGecko's 24h volume into an exit capacity, and
// the gap between market cap and exit capacity is paper.
//
// This is deliberately a transparent back-of-envelope model, not a black box:
// every assumption is a slider in the UI, and the caveats ship with the code
// (see CAVEATS below). Volume can be wash-traded, which makes doors look wider
// than they are — so if anything, these numbers flatter the long tail.

export const DEFAULTS = { participation: 0.1, horizonDays: 30, positionUsd: 10000 };

export const TIERS = [
  { id: "wide", label: "Wide open", blurb: "≥5% of market cap trades daily", color: "#2ee6a8" },
  { id: "tradeable", label: "Tradeable", blurb: "1–5% trades daily", color: "#8be04e" },
  { id: "narrow", label: "Narrow", blurb: "0.2–1% trades daily", color: "#ffc24b" },
  { id: "trapped", label: "Trapped", blurb: "under 0.2% trades daily", color: "#ff7a59" },
  { id: "ghost", label: "Ghost", blurb: "under $1,000 of volume in 24h", color: "#8b93b8" },
];

export const CAVEATS = [
  "24h volume is one day, not an average. A listing spike or a quiet Sunday moves a token a tier; the snapshot timestamp is printed everywhere for exactly this reason.",
  "Reported volume can include wash trading, which makes exit doors look wider than they are. Treat every score here as an upper bound on liquidity, never a guarantee.",
  "The participation rate is an assumption, not a law. 10% of daily volume is a common institutional rule of thumb for 'selling without becoming the price' — drag the slider and watch how much of the conclusion survives.",
  "CoinGecko aggregates CEX and DEX volume. On-chain pool depth (what a Solana swap actually hits) needs the key-only onchain endpoints; the adapter for that enrichment is in src/coingecko.mjs and switches on with COINGECKO_API_KEY.",
  "Market cap uses circulating supply as CoinGecko reports it. Locked, vested or insider-held supply is not separately visible here, which again flatters the tail.",
  "Redeemable claims are excluded, not scored: liquid-staking, LP and lending-receipt tokens (bnSOL, JLP and friends) can be redeemed against their underlying, so traded volume would make some of Solana's largest tokens look trapped when they are not. They are flagged in the snapshot and can be included to see the difference.",
  "This is a liquidity audit, not investment advice. A wide door says you can leave; it says nothing about whether you should enter.",
];

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
// Log-scale points: liquidity spans six orders of magnitude, linear scoring
// would just be a market-cap ranking in a costume.
const logPoints = (value, floor, ceil, points) => {
  if (!(value > 0)) return 0;
  return clamp((Math.log10(value) - Math.log10(floor)) / (Math.log10(ceil) - Math.log10(floor)), 0, 1) * points;
};

export function tierOf(doorWidth, volume24h) {
  if (!(volume24h >= 1000)) return "ghost";
  if (doorWidth >= 0.05) return "wide";
  if (doorWidth >= 0.01) return "tradeable";
  if (doorWidth >= 0.002) return "narrow";
  return "trapped";
}

export function auditToken(t, opts = DEFAULTS) {
  const { participation, horizonDays, positionUsd } = { ...DEFAULTS, ...opts };
  const mcap = t.marketCap || 0;
  const vol = t.volume24h || 0;
  const doorWidth = mcap > 0 ? vol / mcap : 0;
  const dailyExit = vol * participation;
  const exitCapacity = dailyExit * horizonDays;
  const realizable = Math.min(mcap, exitCapacity);
  const dilution = t.fdv && mcap > 0 ? t.fdv / mcap : null;

  // Exit Score 0–100 = door width 50 + absolute volume 30 + dilution 20.
  // Width alone would crown a $5k token that traded $2k; volume alone would
  // crown the majors. Dilution is the second trap: a wide door today with 6x
  // supply still to unlock is a door that narrows on a schedule.
  const doorPts = logPoints(doorWidth, 0.0001, 0.1, 50);
  const volPts = logPoints(vol, 100, 10_000_000, 30);
  const dilutionPts =
    dilution == null ? 10 : clamp(1 - Math.log10(Math.max(1, dilution)) / Math.log10(6), 0, 1) * 20;

  const spark = t.spark7d || [];
  const rets = [];
  for (let i = 1; i < spark.length; i++) if (spark[i - 1] > 0) rets.push(spark[i] / spark[i - 1] - 1);
  const mean = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0;
  const vol7d = rets.length
    ? Math.sqrt(rets.reduce((a, r) => a + (r - mean) ** 2, 0) / rets.length)
    : null;

  return {
    ...t,
    doorWidth,
    tier: tierOf(doorWidth, vol),
    dailyExit,
    exitCapacity,
    realizable,
    paperUsd: Math.max(0, mcap - realizable),
    paperPct: mcap > 0 ? Math.max(0, 1 - realizable / mcap) : 0,
    daysToExitPosition: dailyExit > 0 ? positionUsd / dailyExit : Infinity,
    daysToExitWholeCap: dailyExit > 0 ? mcap / dailyExit : Infinity,
    dilution,
    score: Math.round(doorPts + volPts + dilutionPts),
    scoreParts: { door: Math.round(doorPts), volume: Math.round(volPts), dilution: Math.round(dilutionPts) },
    range24hPct: t.price && t.high24h && t.low24h ? ((t.high24h - t.low24h) / t.price) * 100 : null,
    volatility7d: vol7d,
  };
}

// The audited universe. Defaults are the honest ones: Solana-native only
// (Solana is the single platform CoinGecko lists), no stablecoins, no
// wrapped/staked derivatives, SOL itself kept aside as the benchmark.
export function universe(tokens, { nativeOnly = true, includeDerivatives = false } = {}) {
  return tokens.filter(
    (t) =>
      !t.benchmark &&
      !t.stablecoin &&
      t.marketCap > 0 &&
      t.volume24h != null &&
      (!nativeOnly || t.native) &&
      (includeDerivatives || !t.derivative),
  );
}

const sum = (xs, f) => xs.reduce((a, x) => a + (f(x) || 0), 0);
const median = (xs) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export function summarize(audited, opts = DEFAULTS) {
  const { horizonDays, positionUsd } = { ...DEFAULTS, ...opts };
  const byCap = [...audited].sort((a, b) => b.marketCap - a.marketCap);
  const totalCap = sum(audited, (t) => t.marketCap);
  const tiers = TIERS.map((tier) => {
    const rows = audited.filter((t) => t.tier === tier.id);
    return {
      ...tier,
      count: rows.length,
      cap: sum(rows, (t) => t.marketCap),
      volume: sum(rows, (t) => t.volume24h),
      paper: sum(rows, (t) => t.paperUsd),
    };
  });
  // The long tail proper: everything below the ten largest native tokens.
  const tail = byCap.slice(10);
  return {
    count: audited.length,
    totalCap,
    totalVolume: sum(audited, (t) => t.volume24h),
    realizable: sum(audited, (t) => t.realizable),
    paperUsd: sum(audited, (t) => t.paperUsd),
    paperPct: totalCap ? sum(audited, (t) => t.paperUsd) / totalCap : 0,
    medianDoor: median(audited.map((t) => t.doorWidth)),
    medianVolume: median(audited.map((t) => t.volume24h)),
    medianScore: median(audited.map((t) => t.score)),
    top10Share: totalCap ? sum(byCap.slice(0, 10), (t) => t.marketCap) / totalCap : 0,
    top50Share: totalCap ? sum(byCap.slice(0, 50), (t) => t.marketCap) / totalCap : 0,
    tiers,
    tail: {
      count: tail.length,
      cap: sum(tail, (t) => t.marketCap),
      paperPct: sum(tail, (t) => t.marketCap)
        ? sum(tail, (t) => t.paperUsd) / sum(tail, (t) => t.marketCap)
        : 0,
      medianDoor: median(tail.map((t) => t.doorWidth)),
    },
    slowExit: audited.filter((t) => t.daysToExitPosition > 7).length,
    impossibleExit: audited.filter((t) => t.daysToExitPosition > 90).length,
    ghostCap: tiers.find((t) => t.id === "ghost")?.cap || 0,
    // Robustness cut: the same audit restricted to tokens a sceptic cannot
    // dismiss as dust. If the story only held for $9k memecoins, this is where
    // it would die — so the product prints it.
    millionPlus: (() => {
      const big = audited.filter((t) => t.marketCap >= 1_000_000);
      const cap = sum(big, (t) => t.marketCap);
      return {
        count: big.length,
        cap,
        paperPct: cap ? sum(big, (t) => t.paperUsd) / cap : 0,
        medianDoor: median(big.map((t) => t.doorWidth)),
        slowExit: big.filter((t) => t.daysToExitPosition > 7).length,
        trappedOrGhost: big.filter((t) => t.tier === "trapped" || t.tier === "ghost").length,
      };
    })(),
    diluted: audited.filter((t) => t.dilution >= 3).length,
    down90FromAth: audited.filter((t) => t.athChangePct <= -90).length,
    horizonDays,
    positionUsd,
    largest: byCap[0] || null,
    widestBig: [...audited].filter((t) => t.marketCap >= 10_000_000).sort((a, b) => b.doorWidth - a.doorWidth)[0] || null,
    narrowestBig:
      [...audited].filter((t) => t.marketCap >= 10_000_000 && t.volume24h > 0).sort((a, b) => a.doorWidth - b.doorWidth)[0] || null,
  };
}

export const usd = (n, digits = 1) => {
  if (n == null || !isFinite(n)) return "—";
  const abs = Math.abs(n);
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(digits)}M`;
  if (abs >= 1e3) return `$${(n / 1e3).toFixed(digits)}k`;
  return `$${n.toFixed(abs < 10 ? 2 : 0)}`;
};
export const pct = (x, digits = 1) => (x == null || !isFinite(x) ? "—" : `${(x * 100).toFixed(digits)}%`);
export const days = (d) =>
  !isFinite(d) ? "never" : d < 1 ? `${Math.max(1, Math.round(d * 24))}h` : d < 365 ? `${d.toFixed(d < 10 ? 1 : 0)}d` : d < 36500 ? `${(d / 365).toFixed(1)}y` : "100y+";

// Findings are computed from the snapshot, never hand-written numbers: rerun
// the fetch tomorrow and the story updates itself, including when it stops
// being flattering to the thesis.
export function findings(s, opts = DEFAULTS) {
  const { participation, horizonDays, positionUsd } = { ...DEFAULTS, ...opts };
  const ghost = s.tiers.find((t) => t.id === "ghost");
  const trapped = s.tiers.find((t) => t.id === "trapped");
  const out = [
    {
      headline: `${pct(s.paperPct, 0)} of Solana-native market cap is paper on a ${horizonDays}-day clock`,
      detail: `${s.count} Solana-native tokens carry ${usd(s.totalCap)} of headline market cap. At ${pct(participation, 0)} of daily volume — selling hard without becoming the price — only ${usd(s.realizable)} of it fits through the door in ${horizonDays} days. The other ${usd(s.paperUsd)} exists only as long as nobody tries to leave.`,
    },
    {
      headline: `The median token trades ${pct(s.medianDoor, 2)} of itself per day`,
      detail: `Half of the universe turns over less than ${pct(s.medianDoor, 2)} of its market cap in 24h, on median volume of ${usd(s.medianVolume)}. Market-cap rankings sort these tokens as if they were comparable assets; their exit doors differ by orders of magnitude.`,
    },
    {
      headline: `${ghost.count + trapped.count} tokens are trapped or ghosts — ${usd(ghost.cap + trapped.cap)} of cap behind them`,
      detail: `${ghost.count} tokens did under $1,000 of volume in 24h while still quoting ${usd(ghost.cap)} of combined market cap. Another ${trapped.count} trade under 0.2% of themselves daily. A price with no volume behind it is a souvenir, not a quote.`,
    },
    {
      headline: `A ${usd(positionUsd, 0)} position needs more than a week to exit in ${s.slowExit} of ${s.count} tokens`,
      detail: `In ${s.impossibleExit} of them the same modest position needs over 90 days at ${pct(participation, 0)} participation. This is the number a holder actually feels, and no major ranking page prints it.`,
    },
    {
      headline: `Concentration is the whole story: ten tokens are ${pct(s.top10Share, 0)} of native cap`,
      detail: `The other ${s.tail.count} tokens — the long tail proper — hold ${usd(s.tail.cap)}, of which ${pct(s.tail.paperPct, 0)} is paper on the same ${horizonDays}-day clock, with a median door of ${pct(s.tail.medianDoor, 2)} per day.`,
    },
    {
      headline: `Throw away the dust and it still holds: ${pct(s.millionPlus.paperPct, 0)} paper above $1M`,
      detail: `Restrict the audit to the ${s.millionPlus.count} tokens with at least $1M of market cap — nothing a sceptic can call a dead memecoin — and ${pct(s.millionPlus.paperPct, 0)} of their ${usd(s.millionPlus.cap)} is still paper on a ${horizonDays}-day clock. ${s.millionPlus.trappedOrGhost} of them are trapped or ghosts, and a ${usd(positionUsd, 0)} position needs over a week to exit in ${s.millionPlus.slowExit}. The median door improves to ${pct(s.millionPlus.medianDoor, 2)} a day; the trap does not go away, it just gets better dressed.`,
    },
    {
      headline: `${s.diluted} tokens still have 3x+ supply overhang, ${s.down90FromAth} are down 90%+ from their high`,
      detail: `Fully diluted valuation at least triple the market cap means today's door is scheduled to narrow as supply unlocks. Liquidity risk and dilution risk are usually charted separately; holders experience them as one trap, so the Exit Score prices them together.`,
    },
  ];
  if (s.narrowestBig && s.widestBig) {
    out.push({
      headline: `Same league, different planet: ${s.widestBig.symbol} vs ${s.narrowestBig.symbol}`,
      detail: `Among tokens above $10M, ${s.widestBig.name} (${s.widestBig.symbol}) trades ${pct(s.widestBig.doorWidth)} of its cap daily while ${s.narrowestBig.name} (${s.narrowestBig.symbol}) trades ${pct(s.narrowestBig.doorWidth, 3)} — exiting ${s.narrowestBig.symbol}'s whole cap at ${pct(participation, 0)} participation would take ${days(s.narrowestBig.daysToExitWholeCap)}. Size is not liquidity.`,
    });
  }
  return out;
}
