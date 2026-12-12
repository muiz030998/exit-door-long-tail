# EXIT DOOR — the Solana long-tail liquidity audit

**Market cap is a headline. Liquidity is the truth.**

Every ranking page sorts Solana tokens by market cap, as if a $40M token and a
$40M token were the same kind of object. One of them trades $3M a day. The other
trades $900. EXIT DOOR audits **every Solana-native token on CoinGecko** and
prints the number a holder actually feels:

> **How much of this market cap could actually be sold — and how long would
> *my* position take to get out?**

![EXIT DOOR dashboard](1-hero.png)

### The snapshot in this repo (11 Dec 2026, 17:32 UTC, CoinGecko keyless API)

20,920 coins listed by CoinGecko → 6,914 carrying a Solana mint → 5,006
Solana-native → **4,698 audited** after removing stablecoins, redeemable
derivatives and cap-less rows.

- **$4.8B** of Solana-native market cap; **78% of it ($3.8B) is paper** on a
  30-day clock at 10% of daily volume.
- The **median token trades 0.05% of itself per day, on $4.91 of volume**. SOL
  itself trades 7.85%. Same chain, different planet.
- **3,970 ghost tokens** — under $1,000 of 24h volume, still quoting **$347M**
  of combined market cap. A price with no volume behind it is a souvenir.
- A **$10,000 position needs over a week to exit in 4,349 of 4,698 tokens**;
  in 3,991 it needs over 90 days.
- Ten tokens are 47% of native cap. And the story is not dust: restrict the
  audit to the **240 tokens above $1M** and **78% is still paper**, 71 are
  trapped or ghosts, and $10k still takes over a week to leave 83 of them.
- Ozapay quotes **$88.5M** on **$1,673** of daily volume. Theros: $10.3M on $52.

And the honest stress test, because a model you cannot push on is marketing:
at 20% participation over 90 days, paper falls to **34%**; at a frankly
heroic 40% over 180 days, **19%** — while 4,193 tokens *still* need over a
week to exit $10,000. Generous assumptions shrink the headline. They do not
rescue the long tail. Drag the sliders and check.

## What you get

- **A dashboard** (`dashboard/`) — five liquidity tiers, computed findings, a
  log-scale map of size vs. exit door with the danger quadrant shaded
  (*big, and nobody trading*), a searchable board of every token, and a
  per-token audit drawer with a plain-English verdict, Exit Score breakdown,
  Solana mint, Solscan link and a one-click share card (SVG).
- **Every assumption on a slider.** Participation rate, time horizon and
  position size recompute the entire product live. Drag them to the most
  generous settings you can defend and see how much of the conclusion survives.
  That interaction *is* the argument.
- **A report generator** (`src/report-cli.mjs`) — the same audit as a publishable
  Markdown issue plus a six-post thread, numbers included. Point cron at
  `fetch → build → report` and the weekly newsletter writes itself.
- **Deep links and embeds** — `?token=<coingecko-id>&participation=20&days=90&position=50000`,
  or `?embed=map` / `findings` / `tiers` / `board` for one clean section in a
  newsletter (attribution stays attached). A finding should be linkable, not described.
- **Zero dependencies.** Node ≥18 standard library and vanilla browser JS. No
  build toolchain, no CDN, no API key in the browser. It works from `file://`.

![The map: size is not liquidity](2-map.png)
![One token, audited](3-token.png)
![Computed findings](4-findings.png)

## Run it (60 seconds, no key)

```bash
node src/build.mjs      # bundle the committed CoinGecko snapshot into the dashboard
node src/serve.mjs      # → http://localhost:4173   (or just open dashboard/index.html)
node --test             # arithmetic fixtures + invariants on the real snapshot
node src/report-cli.mjs # out/EXIT-DOOR-AUDIT.md + out/thread.txt
```

Refresh the data whenever you like:

```bash
node src/fetch-snapshot.mjs --fresh   # polite, cached, resumable; keyless works
node src/build.mjs && node src/report-cli.mjs
```

With a CoinGecko API key it simply goes faster and unlocks the key-only onchain
pool-depth enrichment. See `.env.example`; the key is read from the environment
only, never logged, never written to the snapshot, never committed.

## How CoinGecko API is used

CoinGecko data is not decoration here — it defines the universe, supplies every
number, and is the only market data source in the product.

| Endpoint | What it decides |
|---|---|
| `GET /coins/list?include_platform=true` | The universe itself. A token counts as **Solana-native only if Solana is the single platform CoinGecko lists for it**, and its Solana mint comes from this response. |
| `GET /coins/markets?category=stablecoins` | Stablecoin exclusion by CoinGecko's own classification, not a hand-written denylist. |
| `GET /coins/markets?ids=…&sparkline=true&price_change_percentage=24h,7d,30d` | Price, market cap, FDV, 24h volume, supply, ATH, 7d sparkline for the whole Solana universe plus SOL as benchmark. |
| `GET /onchain/networks/solana/tokens/{mint}/pools` *(key-only)* | Real DEX pool depth per mint — the enrichment path in `src/coingecko.mjs`, switched on by `COINGECKO_API_KEY`. |

The single most important methodological choice comes straight from the first
endpoint. The usual way to build a "Solana ecosystem" dashboard is
`category=solana-ecosystem`, which quietly imports the **global** market caps of
USDT, USDC and every multichain token that ever bridged over. EXIT DOOR defines
Solana by mint address and single-platform listing instead, flags multichain
tokens rather than hiding them, and lets you untick *"Solana-native only"* to see
exactly how flattering the other version is.

The second choice matters almost as much: **redeemable claims are excluded, not
scored.** Liquid-staking, LP and lending-receipt tokens — bnSOL, dSOL, jupSOL,
JLP — are among Solana's largest native tokens and barely trade, because holders
redeem them against the underlying instead. A naive volume audit would headline
them as "trapped" and be wrong in the most quotable possible way. EXIT DOOR flags
them in the snapshot, keeps them out of the audit, and says why on screen.

Calls are paced, checkpoint-cached per response, and back off on 429; the
distilled snapshot is committed in parts (`data/snapshot.part*.json`; reassemble with `cat data/snapshot.part*.json > data/snapshot.json`) so every number on screen
can be audited offline, with its timestamp printed everywhere. Attribution
follows the CoinGecko attribution guide: **Data powered by
[CoinGecko](https://www.coingecko.com?utm_source=exitdoor&utm_medium=referral)**,
next to the data, in the dashboard, the report, the thread and every share card.

## How Solana is used

- The audited universe is Solana mints — thousands of them — not a category label.
- Every token carries its mint address, is searchable by mint, and links to the
  mint on Solscan.
- SOL itself is kept aside as the benchmark door every token is compared against.
- The key-only enrichment targets Solana DEX pools specifically
  (`/onchain/networks/solana/…`), because on-chain pool depth is what a Solana
  swap actually hits, and spot volume alone overstates it.

## The model, in the open

```
door width    = 24h volume / market cap
exit capacity = 24h volume × participation × days
paper         = market cap − min(market cap, exit capacity)
```

A seller who does not want to *be* the market can only take a slice of each
day's volume. 10% is a common institutional rule of thumb; 30 days is a
generous month. **Exit Score (0–100)** = door width 50 + absolute volume 30 +
dilution (FDV ÷ cap) 20, log-scaled, because liquidity spans six orders of
magnitude and a linear score would just be a market-cap ranking in a costume.
Width alone would crown a $5k token that traded $2k; volume alone would crown
the majors; and a wide door today with 6× supply still to unlock is a door that
narrows on a schedule, so dilution is priced in.

Tiers: **Wide open** ≥5% of cap trades daily · **Tradeable** 1–5% · **Narrow**
0.2–1% · **Trapped** <0.2% · **Ghost** under $1,000 of 24h volume.

### What this cannot see (also printed in the product)

- 24h volume is one day, not an average. A listing spike or a quiet Sunday
  moves a token a tier; the snapshot timestamp is everywhere for this reason.
- Reported volume can include wash trading, which makes doors look *wider* than
  they are. Every score here is an upper bound on liquidity — if anything, these
  numbers flatter the long tail.
- Participation is an assumption, not a law. That is why it is a slider.
- CoinGecko aggregates CEX and DEX volume; Solana pool depth needs the key-only
  onchain endpoints, and the UI says so instead of pretending.
- Locked, vested and insider-held supply is not separately visible in circulating
  supply, which again flatters the tail.
- A wide door says you can leave. It says nothing about whether you should enter.
  This is a liquidity audit, not investment advice.

## Who it is for

The holder deciding whether a position size is sane before buying, not after.
The writer who needs a Solana liquidity story with defensible numbers and a
linkable chart. The listing or risk team that wants "days to exit $50k" instead
of a market-cap threshold. All three get the same snapshot, the same maths, and
the caveats attached.

## Built during the hackathon — and how

EXIT DOOR was built new during the Long Tail build window (1–15 December 2026),
for the Analytics, Data & Media track. It is not a reskin of an earlier project:
the universe definition, the exit-capacity model, the dashboard, the report
generator and the tests were written for this brief, and the commit history and
snapshot timestamps say so.

**AI disclosure.** This project was built with an AI coding agent, as the track
page explicitly invites (CoinGecko MCP server, Docs MCP and Agent Skill are
listed under "How to get started"). The human entrant chose the problem, owns the
accounts and the submission, and reviewed the result. No results are fabricated:
every figure is computed from the committed CoinGecko snapshot, findings are
generated from the data rather than hand-written, and the test suite pins the
arithmetic and the invariants (realizable + paper = cap; tiers partition the
universe; more time can only open doors) on any snapshot, including one that
stops flattering the thesis.

## Layout

```
src/coingecko.mjs       API adapter: keyless / demo / pro, pacing, 429 backoff
src/fetch-snapshot.mjs  universe + markets → data/snapshot.json (cached, resumable)
src/model.mjs           the audit model — pure functions, single source of truth
src/report.mjs          auto-written audit + thread (shared by Node and browser)
src/report-cli.mjs      out/EXIT-DOOR-AUDIT.md, out/thread.txt
src/build.mjs           offline dashboard bundle (snapshot + inlined model)
src/serve.mjs           zero-dependency static server
dashboard/              index.html · app.css · app.js (+ generated data.js, model.js)
test/model.test.mjs     node --test
docs/VIDEO-SCRIPT.md    the ≤3-minute demo, scene by scene
```

## Next, with an Analyst key

1. Onchain pool depth per mint next to spot volume — *the door a swap actually hits*.
2. Daily snapshots, so doors get a history: which tokens are quietly narrowing?
3. Holder concentration vs. door width — the two traps, crossed.
4. An embeddable "exit door" badge for token pages and newsletters.

---

Data powered by [CoinGecko](https://www.coingecko.com?utm_source=exitdoor&utm_medium=referral).
Not affiliated with or endorsed by CoinGecko. MIT-licensed code; market data
remains subject to CoinGecko's terms.
