# EXIT DOOR — the Solana long-tail liquidity audit

**Market cap is a headline. Liquidity is the truth.**

Snapshot: 2026-12-11T17:32:40.994Z · Data powered by CoinGecko (GET /coins/list?include_platform=true; GET /coins/markets?category=stablecoins; GET /coins/markets?ids=…&sparkline=true&price_change_percentage=24h,7d,30d) ·
Universe: 4698 Solana-native tokens (Solana is the only platform CoinGecko lists for them;
stablecoins, wrapped/staked derivatives and SOL itself excluded) ·
Assumptions: a seller may take 10% of each day's volume, over 30 days,
exiting a $10k position.

## The short version

4698 Solana-native tokens quote **$4.8B** of market cap. On the assumptions above,
**$1.0B** of it fits through the exit door and **$3.8B (78%) is paper** —
value that exists only as long as nobody tries to realise it. The median token trades
0.05% of itself per day, against 7.85% for SOL itself.

## Findings

### 1. 78% of Solana-native market cap is paper on a 30-day clock

4698 Solana-native tokens carry $4.8B of headline market cap. At 10% of daily volume — selling hard without becoming the price — only $1.0B of it fits through the door in 30 days. The other $3.8B exists only as long as nobody tries to leave.

### 2. The median token trades 0.05% of itself per day

Half of the universe turns over less than 0.05% of its market cap in 24h, on median volume of $4.91. Market-cap rankings sort these tokens as if they were comparable assets; their exit doors differ by orders of magnitude.

### 3. 4008 tokens are trapped or ghosts — $733.9M of cap behind them

3970 tokens did under $1,000 of volume in 24h while still quoting $347.4M of combined market cap. Another 38 trade under 0.2% of themselves daily. A price with no volume behind it is a souvenir, not a quote.

### 4. A $10k position needs more than a week to exit in 4349 of 4698 tokens

In 3991 of them the same modest position needs over 90 days at 10% participation. This is the number a holder actually feels, and no major ranking page prints it.

### 5. Concentration is the whole story: ten tokens are 47% of native cap

The other 4688 tokens — the long tail proper — hold $2.5B, of which 79% is paper on the same 30-day clock, with a median door of 0.05% per day.

### 6. Throw away the dust and it still holds: 78% paper above $1M

Restrict the audit to the 240 tokens with at least $1M of market cap — nothing a sceptic can call a dead memecoin — and 78% of their $4.6B is still paper on a 30-day clock. 71 of them are trapped or ghosts, and a $10k position needs over a week to exit in 83. The median door improves to 2.08% a day; the trap does not go away, it just gets better dressed.

### 7. 73 tokens still have 3x+ supply overhang, 4218 are down 90%+ from their high

Fully diluted valuation at least triple the market cap means today's door is scheduled to narrow as supply unlocks. Liquidity risk and dilution risk are usually charted separately; holders experience them as one trap, so the Exit Score prices them together.

### 8. Same league, different planet: ACT vs THEROS

Among tokens above $10M, Act I The AI Prophecy (ACT) trades 114.4% of its cap daily while Theros (THEROS) trades 0.001% — exiting THEROS's whole cap at 10% participation would take 100y+. Size is not liquidity.

## Five doors

| Door | Meaning | Tokens | Market cap | 24h volume | Paper |
|---|---|---|---|---|---|
| Wide open | ≥5% of market cap trades daily | 416 | $2.4B | $382.0M | $1.5B |
| Tradeable | 1–5% trades daily | 193 | $1.4B | $42.2M | $1.3B |
| Narrow | 0.2–1% trades daily | 81 | $311.4M | $1.3M | $307.4M |
| Trapped | under 0.2% trades daily | 38 | $386.5M | $244.7k | $385.7M |
| Ghost | under $1,000 of volume in 24h | 3970 | $347.4M | $250.2k | $346.7M |

## Where the paper dollars are

| Token | Market cap | 24h volume | Door/day | Door | Paper | Exit $10k | Score |
|---|---|---|---|---|---|---|---|
| Pump.fun (PUMP) | $809.4M | $51.6M | 6.37% | Wide open | 81% | 1h | 87 |
| Raydium (RAY) | $307.8M | $13.9M | 4.51% | Tradeable | 86% | 1h | 86 |
| Grass (GRASS) | $233.7M | $23.9M | 10.21% | Wide open | 69% | 1h | 97 |
| Backpack (BP) | $151.4M | $2.3M | 1.49% | Tradeable | 96% | 1h | 67 |
| Zebec Network (ZBCN) | $133.2M | $7.0M | 5.26% | Wide open | 84% | 1h | 94 |
| Collector Crypt (CARDS) | $115.6M | $2.4M | 2.04% | Tradeable | 94% | 1h | 76 |
| Kamino (KMNO) | $114.2M | $3.8M | 3.29% | Tradeable | 90% | 1h | 84 |
| BCGame Coin (BC) | $95.3M | $82.7k | 0.09% | Trapped | 100% | 1.2d | 41 |
| Ozapay (OZA) | $88.5M | $1.7k | 0.00% | Trapped | 100% | 60d | 26 |
| YZY (YZY) | $87.9M | $203.0k | 0.23% | Narrow | 99% | 12h | 49 |
| deBridge (DBR) | $86.6M | $1.5M | 1.69% | Tradeable | 95% | 2h | 77 |
| Meteora (MET) | $95.0M | $4.6M | 4.85% | Tradeable | 85% | 1h | 87 |

## Big, and barely trading (market cap ≥ $10M, narrowest doors)

| Token | Market cap | 24h volume | Door/day | Door | Paper | Exit $10k | Score |
|---|---|---|---|---|---|---|---|
| Theros (THEROS) | $10.3M | $52 | 0.00% | Ghost | 100% | 5.2y | 10 |
| UnityWallet Token (UNT) | $36.8M | $457 | 0.00% | Ghost | 100% | 219d | 19 |
| Ozapay (OZA) | $88.5M | $1.7k | 0.00% | Trapped | 100% | 60d | 26 |
| AI XOVIA (AIX) | $12.5M | $1.3k | 0.01% | Trapped | 100% | 75d | 27 |
| Qkacoin (QKA) | $14.6M | $1.8k | 0.01% | Trapped | 100% | 57d | 29 |
| catwifhat ($CWIF) | $10.1M | $1.3k | 0.01% | Trapped | 100% | 76d | 29 |
| Doge Head Coin (DHC) | $11.2M | $2.4k | 0.02% | Trapped | 100% | 42d | 34 |
| Verse World (VERSE) | $10.6M | $7.4k | 0.07% | Trapped | 100% | 14d | 45 |
| BCGame Coin (BC) | $95.3M | $82.7k | 0.09% | Trapped | 100% | 1.2d | 41 |
| TDCCP (TDCCP) | $10.3M | $10.1k | 0.10% | Trapped | 100% | 9.9d | 49 |
| Infinity Gaming ($INF8) | $43.8M | $43.8k | 0.10% | Trapped | 100% | 2.3d | 50 |
| Credible Finance (CRED) | $15.9M | $17.7k | 0.11% | Trapped | 100% | 5.6d | 51 |

## The doors that actually open (best Exit Scores)

| Token | Market cap | 24h volume | Door/day | Door | Paper | Exit $10k | Score |
|---|---|---|---|---|---|---|---|
| SpaceX (Backpack Securities) (SPCX) | $15.1M | $10.1M | 66.61% | Wide open | 0% | 1h | 100 |
| Act I The AI Prophecy (ACT) | $11.7M | $13.4M | 114.45% | Wide open | 0% | 1h | 100 |
| Micron Technology (Backpack Securities) (MU) | $5.2M | $16.2M | 313.76% | Wide open | 0% | 1h | 100 |
| パンチ (Punch) (PUNCH) | $3.7M | $16.8M | 453.25% | Wide open | 0% | 1h | 100 |
| Fartcoin (FARTCOIN) | $55.9M | $7.1M | 12.61% | Wide open | 62% | 1h | 99 |
| Jelly-My-Jelly (JELLYJELLY) | $51.1M | $5.8M | 11.29% | Wide open | 66% | 1h | 99 |
| Peanut the Squirrel (PNUT) | $22.9M | $7.7M | 33.64% | Wide open | 0% | 1h | 99 |
| Melania Meme (MELANIA) | $44.6M | $4.3M | 9.66% | Wide open | 71% | 1h | 98 |
| STONK (STONK) | $38.7M | $4.1M | 10.63% | Wide open | 68% | 1h | 98 |
| BOOK OF MEME (BOME) | $27.3M | $4.2M | 15.30% | Wide open | 54% | 1h | 98 |
| Zerebro (ZEREBRO) | $21.7M | $4.6M | 21.24% | Wide open | 36% | 1h | 98 |
| Grass (GRASS) | $233.7M | $23.9M | 10.21% | Wide open | 69% | 1h | 97 |

## Method

- `door width = 24h volume / market cap`
- `exit capacity = 24h volume x participation x days`
- `paper = market cap - min(market cap, exit capacity)`
- Exit Score 0-100 = door width 50 + absolute volume 30 + dilution (FDV/cap) 20, log-scaled.
- Universe from CoinGecko platform data: 20,920 listed coins,
  6,914 carrying a Solana mint, 5,006 Solana-native.
  Defining "Solana" by mint and single-platform listing is what keeps global USDT/USDC and
  multichain market caps out of these totals — the most common way Solana ecosystem numbers lie.

## What this cannot see

- 24h volume is one day, not an average. A listing spike or a quiet Sunday moves a token a tier; the snapshot timestamp is printed everywhere for exactly this reason.
- Reported volume can include wash trading, which makes exit doors look wider than they are. Treat every score here as an upper bound on liquidity, never a guarantee.
- The participation rate is an assumption, not a law. 10% of daily volume is a common institutional rule of thumb for 'selling without becoming the price' — drag the slider and watch how much of the conclusion survives.
- CoinGecko aggregates CEX and DEX volume. On-chain pool depth (what a Solana swap actually hits) needs the key-only onchain endpoints; the adapter for that enrichment is in src/coingecko.mjs and switches on with COINGECKO_API_KEY.
- Market cap uses circulating supply as CoinGecko reports it. Locked, vested or insider-held supply is not separately visible here, which again flatters the tail.
- Redeemable claims are excluded, not scored: liquid-staking, LP and lending-receipt tokens (bnSOL, JLP and friends) can be redeemed against their underlying, so traded volume would make some of Solana's largest tokens look trapped when they are not. They are flagged in the snapshot and can be included to see the difference.
- This is a liquidity audit, not investment advice. A wide door says you can leave; it says nothing about whether you should enter.

---
Data powered by CoinGecko. Generated by EXIT DOOR, built for the Long Tail hackathon
(CoinGecko API x Superteam, Solana). A liquidity audit, not investment advice.
