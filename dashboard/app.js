/* EXIT DOOR dashboard. Vanilla JS, no build step, no CDN — it must still work
   opened from a folder on a plane. Model + report code arrive in model.js,
   inlined verbatim from src/ by src/build.mjs. */
"use strict";
const S = window.SNAPSHOT;
const $ = (id) => document.getElementById(id);
const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tierOfId = (id) => TIERS.find((t) => t.id === id);
let shown = 40, audited = [], summary = null, opts = { ...DEFAULTS }, points = [], selected = null;

const when = new Date(S.fetchedAt);
$("stamp").innerHTML = `CoinGecko snapshot<br>${when.toISOString().slice(0, 16).replace("T", " ")} UTC · ${esc(S.apiMode)} API`;
$("footStamp").textContent = `Snapshot ${when.toISOString().slice(0, 16).replace("T", " ")} UTC`;
$("caveats").innerHTML = CAVEATS.map((c) => `<li>${esc(c)}</li>`).join("");
$("legend").innerHTML = TIERS.map((t) => `<span><i style="background:${t.color}"></i>${t.label} — ${t.blurb}</span>`).join("");
$("tierFilter").innerHTML += TIERS.map((t) => `<option value="${t.id}">${t.label}</option>`).join("");
$("universeText").innerHTML =
  `CoinGecko lists <strong>${S.universe.coingeckoCoins.toLocaleString()}</strong> coins; ` +
  `<strong>${S.universe.withSolanaMint.toLocaleString()}</strong> carry a Solana mint; ` +
  `<strong>${S.universe.solanaNative.toLocaleString()}</strong> are Solana-<em>native</em> — Solana is the only platform listed for them. ` +
  `That single rule is what keeps global USDT, USDC and multichain market caps out of "Solana" totals, the most common way ecosystem numbers lie. ` +
  `Stablecoins (CoinGecko's own category), wrapped/staked derivatives and SOL itself are excluded from the audit; SOL stays as the benchmark. Untick "Solana-native only" on the board to see what the flattering version looks like.`;

function readOpts() {
  opts = {
    participation: Number($("participation").value) / 100,
    horizonDays: Number($("horizon").value),
    positionUsd: Math.round(10 ** Number($("position").value) / 100) * 100,
  };
  $("participationOut").textContent = pct(opts.participation, 0);
  $("horizonOut").textContent = `${opts.horizonDays} days`;
  $("positionOut").textContent = usd(opts.positionUsd, 0);
}

const benchmark = () => {
  const sol = S.tokens.find((t) => t.benchmark);
  return sol ? auditToken(sol, opts) : null;
};

function render() {
  readOpts();
  audited = universe(S.tokens, { nativeOnly: $("nativeOnly").checked }).map((t) => auditToken(t, opts));
  summary = summarize(audited, opts);
  const s = summary, sol = benchmark();
  const ghost = s.tiers.find((t) => t.id === "ghost");

  $("lede").innerHTML =
    `<strong>${s.count} ${$("nativeOnly").checked ? "Solana-native" : "Solana-listed"} tokens</strong> quote ` +
    `<strong>${usd(s.totalCap)}</strong> of market cap on CoinGecko. Sell at ${pct(opts.participation, 0)} of daily volume ` +
    `for ${opts.horizonDays} days and <strong>${usd(s.realizable)}</strong> fits through the door. ` +
    `The other <strong>${usd(s.paperUsd)}</strong> exists only as long as nobody tries to leave.`;

  $("stats").innerHTML = [
    ["hot", pct(s.paperPct, 0), `of market cap is paper on a ${opts.horizonDays}-day clock (${usd(s.paperUsd)} of ${usd(s.totalCap)})`],
    ["mid", pct(s.medianDoor, 2), `of itself traded per day by the median token${sol ? ` — SOL itself trades ${pct(sol.doorWidth, 2)}` : ""}`],
    ["hot", `${ghost.count}`, `ghost tokens: under $1,000 of 24h volume, still quoting ${usd(ghost.cap)} of cap`],
    ["good", `${s.slowExit}/${s.count}`, `tokens where your ${usd(opts.positionUsd, 0)} needs over a week to exit (${s.impossibleExit} need 90+ days)`],
  ].map(([cls, b, span]) => `<div class="stat ${cls}"><b>${b}</b><span>${span}</span></div>`).join("");

  $("tierBars").innerHTML = s.tiers.map((t) => `
    <div class="tierRow">
      <div class="name" style="color:${t.color}">${t.label}<small>${t.blurb}</small></div>
      <div class="bar"><i style="width:${s.count ? (t.count / s.count) * 100 : 0}%;background:${t.color}"></i></div>
      <div class="nums"><b>${t.count}</b> tokens · <b>${usd(t.cap)}</b> cap · ${usd(t.volume)} vol/day</div>
    </div>`).join("");

  $("findingCards").innerHTML = findings(s, opts)
    .map((f) => `<article class="card"><h3>${esc(f.headline)}</h3><p>${esc(f.detail)}</p></article>`).join("");

  drawScatter();
  renderRows();
  if (selected) openDrawer(selected, false);
}

/* --- scatter: log market cap x log door width --------------------------- */
function drawScatter() {
  const cv = $("scatter"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, L = 78, R = 24, T = 26, B = 52;
  ctx.clearRect(0, 0, W, H);
  const rows = audited.filter((t) => t.marketCap > 0 && t.doorWidth > 0);
  const x0 = 3, x1 = Math.max(8, Math.ceil(Math.log10(Math.max(...rows.map((t) => t.marketCap)))));
  const y0 = -5, y1 = 0.5;
  const X = (v) => L + ((Math.log10(v) - x0) / (x1 - x0)) * (W - L - R);
  const Y = (v) => T + (1 - (Math.log10(Math.max(v, 10 ** y0)) - y0) / (y1 - y0)) * (H - T - B);

  // danger quadrant: big and barely trading
  ctx.fillStyle = "rgba(255,122,89,.07)";
  ctx.fillRect(X(1e7), Y(0.002), W - R - X(1e7), H - B - Y(0.002));
  ctx.fillStyle = "rgba(255,122,89,.75)"; ctx.font = "12px ui-monospace,monospace";
  ctx.fillText("BIG, AND NOBODY TRADING", X(1e7) + 10, H - B - 10);

  ctx.strokeStyle = "#1a2242"; ctx.fillStyle = "#6b74a0"; ctx.lineWidth = 1;
  for (let e = x0; e <= x1; e++) {
    const x = X(10 ** e); ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, H - B); ctx.stroke();
    ctx.fillText(usd(10 ** e, 0), x - 14, H - B + 20);
  }
  for (const v of [0.00001, 0.0001, 0.001, 0.002, 0.01, 0.05, 0.1, 1]) {
    const y = Y(v);
    ctx.strokeStyle = v === 0.002 || v === 0.05 ? "#2a3560" : "#151c36";
    ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - R, y); ctx.stroke();
    ctx.fillStyle = "#6b74a0"; ctx.fillText(pct(v, v < 0.001 ? 3 : v < 0.01 ? 2 : 0), 8, y + 4);
  }
  ctx.fillText("market cap →", W - 130, H - 12);
  ctx.save(); ctx.translate(16, 120); ctx.rotate(-Math.PI / 2); ctx.fillText("door / day →", 0, 0); ctx.restore();

  points = rows.map((t) => ({ t, x: X(t.marketCap), y: Y(t.doorWidth) }));
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.t.marketCap >= 1e8 ? 5 : 3.2, 0, 7);
    ctx.fillStyle = tierOfId(p.t.tier).color + "cc"; ctx.fill();
  }
  // name the extremes a reader will look for
  ctx.font = "700 12px ui-monospace,monospace";
  const named = [summary.largest, summary.narrowestBig, summary.widestBig].filter(Boolean);
  for (const t of named) {
    const p = points.find((q) => q.t.id === t.id); if (!p) continue;
    ctx.strokeStyle = "#eef1ff"; ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, 7); ctx.stroke();
    ctx.fillStyle = "#eef1ff"; ctx.fillText(t.symbol, p.x + 11, p.y + 4);
  }
}
function nearest(ev) {
  const cv = $("scatter"), r = cv.getBoundingClientRect();
  const x = ((ev.clientX - r.left) / r.width) * cv.width, y = ((ev.clientY - r.top) / r.height) * cv.height;
  let best = null, bd = 18;
  for (const p of points) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
  return best;
}
$("scatter").addEventListener("mousemove", (ev) => {
  const p = nearest(ev), tip = $("tip");
  if (!p) { tip.style.opacity = 0; return; }
  const r = $("scatter").getBoundingClientRect();
  tip.innerHTML = `<b>${esc(p.t.name)} (${esc(p.t.symbol)})</b><br>${usd(p.t.marketCap)} cap · ${usd(p.t.volume24h)} vol<br>door ${pct(p.t.doorWidth, 2)}/day · score ${p.t.score}`;
  tip.style.left = Math.min(r.width - 240, ev.clientX - r.left + 16) + "px";
  tip.style.top = ev.clientY - r.top + 14 + "px";
  tip.style.opacity = 1;
});
$("scatter").addEventListener("click", (ev) => { const p = nearest(ev); if (p) openDrawer(p.t.id); });

/* --- board --------------------------------------------------------------- */
function visibleRows() {
  const q = $("q").value.trim().toLowerCase(), tier = $("tierFilter").value, sort = $("sort").value;
  let rows = audited.filter((t) =>
    (!tier || t.tier === tier) &&
    (!q || t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q) || (t.mint || "").toLowerCase().includes(q)));
  if (sort === "narrow") rows = rows.filter((t) => t.marketCap >= 1e7 && t.volume24h > 0).sort((a, b) => a.doorWidth - b.doorWidth);
  else rows.sort((a, b) => (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity));
  return rows;
}
function renderRows() {
  const rows = visibleRows();
  $("rowCount").textContent = `${rows.length} tokens`;
  $("rows").innerHTML = rows.slice(0, shown).map((t) => {
    const tier = tierOfId(t.tier);
    return `<tr class="row" data-id="${esc(t.id)}">
      <td><div class="tok">${t.image ? `<img src="${esc(t.image)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
        <div><b>${esc(t.name)}</b><small>${esc(t.symbol)}${t.native ? "" : " · multichain"}${t.rank ? ` · #${t.rank}` : ""}</small></div></div></td>
      <td class="n">${usd(t.marketCap)}</td><td class="n">${usd(t.volume24h)}</td>
      <td class="n">${pct(t.doorWidth, t.doorWidth < 0.001 ? 3 : 2)}</td>
      <td><span class="pill" style="background:${tier.color}22;color:${tier.color}">${tier.label}</span></td>
      <td class="n">${pct(t.paperPct, 0)}</td><td class="n">${days(t.daysToExitPosition)}</td>
      <td class="n">${t.dilution ? t.dilution.toFixed(2) + "x" : "—"}</td>
      <td class="n ${t.change7d >= 0 ? "up" : "down"}">${t.change7d == null ? "—" : (t.change7d >= 0 ? "+" : "") + t.change7d.toFixed(1) + "%"}</td>
      <td class="n"><span class="score" style="border-color:${tier.color};color:${tier.color}">${t.score}</span></td></tr>`;
  }).join("") || `<tr><td colspan="10" style="color:var(--muted)">No token matches. The long tail is long, but not that long.</td></tr>`;
  $("more").style.display = rows.length > shown ? "" : "none";
  document.querySelectorAll("tr.row").forEach((tr) => tr.addEventListener("click", () => openDrawer(tr.dataset.id)));
}

/* --- token drawer + share card ------------------------------------------- */
function sparkSvg(t, w = 368, h = 74) {
  const s = (t.spark7d || []).filter((v) => v > 0);
  if (s.length < 3) return "";
  const lo = Math.min(...s), hi = Math.max(...s), span = hi - lo || 1;
  const pts = s.map((v, i) => `${((i / (s.length - 1)) * w).toFixed(1)},${(h - 6 - ((v - lo) / span) * (h - 12)).toFixed(1)}`).join(" ");
  const c = s[s.length - 1] >= s[0] ? "#2ee6a8" : "#ff7a59";
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="7 day price"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2"/></svg>`;
}
function verdict(t) {
  const p = usd(opts.positionUsd, 0);
  if (t.tier === "ghost") return `<b>This is a souvenir, not a quote.</b> ${esc(t.symbol)} quotes ${usd(t.marketCap)} of market cap on ${usd(t.volume24h)} of 24h volume. Your ${p} would need ${days(t.daysToExitPosition)} at ${pct(opts.participation, 0)} of daily volume — in practice, you would be the market.`;
  if (t.tier === "trapped") return `<b>Big doorframe, narrow door.</b> Only ${pct(t.doorWidth, 3)} of ${esc(t.symbol)} trades per day, so ${pct(t.paperPct, 0)} of its cap is paper on a ${opts.horizonDays}-day clock and your ${p} takes ${days(t.daysToExitPosition)} to leave politely.`;
  if (t.tier === "narrow") return `<b>You can leave, slowly.</b> ${esc(t.symbol)} turns over ${pct(t.doorWidth, 2)} a day; ${p} exits in ${days(t.daysToExitPosition)}, but the whole cap would need ${days(t.daysToExitWholeCap)}. Fine for one holder, fatal for a crowd.`;
  if (t.tier === "tradeable") return `<b>A real market.</b> ${pct(t.doorWidth, 2)} of ${esc(t.symbol)} trades daily and your ${p} is out in ${days(t.daysToExitPosition)}.${t.dilution >= 3 ? ` Watch the second trap though: ${t.dilution.toFixed(1)}x supply overhang narrows this door on a schedule.` : ""}`;
  return `<b>Wide open.</b> ${pct(t.doorWidth, 1)} of ${esc(t.symbol)} changes hands every day. Liquidity is not the risk here — ${t.change30d != null ? `a ${t.change30d.toFixed(0)}% 30-day move says price might be` : "price might be"}.`;
}
function openDrawer(id, scroll = true) {
  const t = audited.find((x) => x.id === id);
  if (!t) return;
  selected = id;
  const tier = tierOfId(t.tier), sol = benchmark();
  const meter = (label, v, max) => `<div class="meterLabel"><span>${label}</span><span>${v}/${max}</span></div>
    <div class="meter"><i style="width:${(v / max) * 100}%;background:${tier.color}"></i></div>`;
  $("drawer").innerHTML = `
    <button class="close" id="closeDrawer">✕</button>
    <span class="pill" style="background:${tier.color}22;color:${tier.color}">${tier.label} · Exit Score ${t.score}/100</span>
    <h2>${esc(t.name)}</h2>
    <div class="mint">${esc(t.symbol)}${t.mint ? ` · Solana mint ${esc(t.mint)}` : ""}</div>
    ${sparkSvg(t)}
    <div class="verdict">${verdict(t)}</div>
    ${meter("Door width", t.scoreParts.door, 50)}${meter("Absolute volume", t.scoreParts.volume, 30)}${meter("Dilution", t.scoreParts.dilution, 20)}
    <dl class="kv">
      <dt>Market cap</dt><dd>${usd(t.marketCap, 2)}</dd>
      <dt>Fully diluted</dt><dd>${usd(t.fdv, 2)}${t.dilution ? ` (${t.dilution.toFixed(2)}x)` : ""}</dd>
      <dt>24h volume</dt><dd>${usd(t.volume24h, 2)}</dd>
      <dt>Door per day</dt><dd>${pct(t.doorWidth, 3)}${sol ? ` · SOL ${pct(sol.doorWidth, 2)}` : ""}</dd>
      <dt>Realizable in ${opts.horizonDays}d</dt><dd>${usd(t.realizable)}</dd>
      <dt>Paper</dt><dd>${usd(t.paperUsd)} (${pct(t.paperPct, 0)})</dd>
      <dt>Exit your ${usd(opts.positionUsd, 0)}</dt><dd>${days(t.daysToExitPosition)}</dd>
      <dt>Exit the whole cap</dt><dd>${days(t.daysToExitWholeCap)}</dd>
      <dt>Price</dt><dd>${t.price == null ? "—" : "$" + Number(t.price).toPrecision(4)}</dd>
      <dt>24h / 7d / 30d</dt><dd>${[t.change24h, t.change7d, t.change30d].map((v) => v == null ? "—" : v.toFixed(1) + "%").join(" / ")}</dd>
      <dt>From all-time high</dt><dd>${t.athChangePct == null ? "—" : t.athChangePct.toFixed(1) + "%"}${t.athDate ? ` (${t.athDate.slice(0, 10)})` : ""}</dd>
      <dt>Platforms</dt><dd>${esc(t.platforms.join(", ") || "—")}</dd>
    </dl>
    <div class="actions">
      <button class="primary" id="cardBtn">Download share card</button>
      ${t.mint ? `<a href="https://solscan.io/token/${encodeURIComponent(t.mint)}" target="_blank" rel="noopener"><button>Mint on Solscan ↗</button></a>` : ""}
      <a href="https://www.coingecko.com/en/coins/${encodeURIComponent(t.id)}" target="_blank" rel="noopener"><button>CoinGecko ↗</button></a>
    </div>
    <p style="color:var(--dim);font-size:12px">Data powered by CoinGecko · snapshot ${esc(S.fetchedAt.slice(0, 16).replace("T", " "))} UTC · assumptions: ${pct(opts.participation, 0)} of daily volume, ${opts.horizonDays} days. Volume can be wash-traded; treat this door as an upper bound.</p>`;
  $("drawer").classList.add("open");
  $("closeDrawer").onclick = () => { $("drawer").classList.remove("open"); selected = null; };
  $("cardBtn").onclick = () => download(`${t.symbol.toLowerCase()}-exit-door.svg`, shareCard(t), "image/svg+xml");
  if (scroll) $("drawer").scrollTop = 0;
}
function shareCard(t) {
  const tier = tierOfId(t.tier);
  const line = (y, k, v) => `<text x="56" y="${y}" fill="#9aa3c7" font-size="24">${k}</text><text x="1144" y="${y}" fill="#eef1ff" font-size="30" font-family="monospace" text-anchor="end">${v}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Helvetica,Arial,sans-serif">
<rect width="1200" height="630" fill="#070a14"/><rect x="0" y="0" width="14" height="630" fill="${tier.color}"/>
<text x="56" y="82" fill="#2ee6a8" font-size="22" letter-spacing="6">EXIT DOOR · SOLANA LIQUIDITY AUDIT</text>
<text x="56" y="168" fill="#eef1ff" font-size="68" font-weight="bold">${esc(t.name)} (${esc(t.symbol)})</text>
<text x="56" y="222" fill="${tier.color}" font-size="34" font-weight="bold">${tier.label} — Exit Score ${t.score}/100</text>
${line(308, "Market cap (the headline)", usd(t.marketCap))}
${line(368, "Trades per day (the door)", pct(t.doorWidth, 2) + " of itself")}
${line(428, `Paper on a ${opts.horizonDays}-day clock`, pct(t.paperPct, 0) + "  ·  " + usd(t.paperUsd))}
${line(488, `Days to exit ${usd(opts.positionUsd, 0)} politely`, days(t.daysToExitPosition))}
<text x="56" y="572" fill="#6b74a0" font-size="21">Data powered by CoinGecko · ${esc(S.fetchedAt.slice(0, 10))} · ${pct(opts.participation, 0)} of daily volume · market cap is a headline, liquidity is the truth</text>
</svg>`;
}
function download(name, text, type = "text/markdown") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* --- wiring ---------------------------------------------------------------- */
["participation", "horizon", "position"].forEach((id) => $(id).addEventListener("input", render));
$("nativeOnly").addEventListener("change", () => { shown = 40; render(); });
["q", "tierFilter", "sort"].forEach((id) => $(id).addEventListener("input", () => { shown = 40; renderRows(); }));
$("more").addEventListener("click", () => { shown += 60; renderRows(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("drawer").classList.remove("open"); selected = null; } });
$("downloadReport").addEventListener("click", () =>
  download(`exit-door-audit-${S.fetchedAt.slice(0, 10)}.md`,
    reportMarkdown({ snapshot: S, summary, audited, opts, benchmark: benchmark() })));
$("copyThread").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(threadText({ summary, opts })); $("copyNote").textContent = "Thread copied — six posts, numbers included."; }
  catch { download("exit-door-thread.txt", threadText({ summary, opts }), "text/plain"); $("copyNote").textContent = "Clipboard blocked, so the thread downloaded instead."; }
});
/* Deep links: ?token=jupiter-exchange-solana&participation=20&days=90&position=50000
   A finding should be linkable, not described. Writers can cite the exact audit
   they are quoting, and the demo video and screenshots are reproducible URLs. */
(function fromUrl() {
  const p = new URLSearchParams(location.search);
  if (p.get("participation")) $("participation").value = p.get("participation");
  if (p.get("days")) $("horizon").value = p.get("days");
  if (p.get("position")) $("position").value = Math.log10(Number(p.get("position")));
  if (p.get("sort")) $("sort").value = p.get("sort");
  if (p.get("q")) $("q").value = p.get("q");
  render();
  if (p.get("token")) openDrawer(p.get("token"));
  if (p.get("embed")) {
    // ?embed=map (or findings/tiers/board) — one section, clean, for newsletters
    // and articles. Attribution stays in the footer; embeds do not get to drop it.
    document.querySelectorAll("main > section").forEach((el) => {
      if (el.id !== p.get("embed")) el.style.display = "none";
    });
    document.querySelector(".top").style.display = "none";
  }
  if (p.get("view")) {
    document.documentElement.style.scrollBehavior = "auto";
    document.getElementById(p.get("view"))?.scrollIntoView({ behavior: "instant", block: "start" });
  }
})();
