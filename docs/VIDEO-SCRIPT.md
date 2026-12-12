# Naskah video demo EXIT DOOR — ≤3 menit, bisu, tanpa wajah/suara

Syarat resmi: video demo sampai 3 menit (YouTube/Loom/X), bisa dilihat siapa pun yang
punya link. Format kita: **rekaman layar + teks besar di layar**. Tidak ada wajah,
tidak ada suara, tidak ada nama pribadi di layar. Musik bebas hak cipta opsional;
bisu total juga sah.

## Persiapan (5 menit)

- Buka dashboard live (atau `node src/serve.mjs` → http://localhost:4173), zoom 100%,
  jendela penuh 1920×1080 kalau bisa. Matikan notifikasi, tutup tab lain.
- Rekam dengan OBS (gratis) / Xbox Game Bar (Win+G) / QuickTime. Mikrofon OFF.
- Teks di layar: tambahkan sebagai caption di editor gratis (CapCut/Clipchamp/iMovie),
  font besar putih dengan latar gelap, bawah tengah. Atau cetak tiap kartu teks sebagai
  slide 2 detik di antara rekaman — lebih gampang dan terlihat rapi.
- Angka di teks bawah ditulis sebagai `[di layar]` bila harus disalin dari snapshot
  terakhir sebelum rekaman, supaya video tidak pernah mengklaim angka basi.

## Adegan demi adegan (target 2:40)

**0:00–0:08 — Kartu judul**
Teks: `EXIT DOOR` / `Market cap is a headline. Liquidity is the truth.`
Layar: hero dashboard, diam.

**0:08–0:28 — Masalahnya**
Teks: `Every ranking page sorts Solana tokens by market cap.` →
`Nobody prints the number a holder feels: can I actually sell this?`
Layar: gulir pelan dari judul ke empat statistik besar. Berhenti di angka "% paper".

**0:28–0:52 — Modelnya, jujur dan bisa digeser**
Teks: `One transparent model: you may take 10% of each day's volume, for 30 days.` →
`What doesn't fit through the door is paper.`
Layar: geser slider participation 10% → 40%, lalu horizon 30 → 180 hari. Angka berubah
langsung. Teks: `Drag the assumptions to the most generous settings you can defend.`
Kembalikan ke 10% / 30 hari / $10.000.

**0:52–1:18 — Lima pintu + temuan**
Teks: `[jumlah] Solana-native tokens. Five doors — from wide open to ghost.` →
`[jumlah] tokens did under $1,000 of volume in 24h, and still quote [cap] of market cap.`
Layar: bagian "Five doors", lalu gulir ke kartu temuan. Teks kecil:
`Findings are computed from the snapshot, not hand-written.`

**1:18–1:48 — Petanya**
Teks: `Size is not liquidity.` → `Bottom-right is the danger quadrant: big, and nobody trading.`
Layar: scatter. Arahkan kursor ke satu titik besar di kuadran bahaya (tooltip muncul),
lalu klik titik itu.

**1:48–2:16 — Satu token diaudit**
Teks: `Every token gets a verdict, an Exit Score, and days-to-exit for YOUR position.`
Layar: drawer token terbuka. Tunjuk skor, "paper", "exit the whole cap", link mint Solscan.
Klik `Download share card` — kartu SVG terunduh. Teks:
`One click: a shareable card, attribution included.`

**2:16–2:34 — Kenapa angkanya bisa dipercaya**
Teks: `Solana-native means Solana is the ONLY platform CoinGecko lists —` →
`so global USDT and multichain caps never leak into "Solana" totals.`
Layar: bagian Method; sorot daftar "What this cannot see" sebentar.
Teks: `Caveats ship with the code. Volume can be wash-traded, so every door is an upper bound.`

**2:34–2:48 — Penutup**
Layar: klik `Download this audit as a report`, lalu kembali ke hero.
Teks: `A dashboard, a weekly report generator, and a thread — from one CoinGecko snapshot.` →
`EXIT DOOR. Data powered by CoinGecko.`

## Judul + deskripsi upload (salin tempel)

Judul: `EXIT DOOR — how much of Solana's long tail can actually be sold? (CoinGecko API × Superteam)`

Deskripsi:

```
Market cap is a headline. Liquidity is the truth.

EXIT DOOR audits every Solana-native token on CoinGecko and asks how much of its
market cap could actually be sold: door width (24h volume / market cap), paper cap
on a 30-day clock, days-to-exit for your position size, and an Exit Score that prices
liquidity and dilution together. Every assumption is a slider; every caveat ships
with the code.

Live demo: [link]
Repo: [link]
Data powered by CoinGecko. Built during the Long Tail hackathon (1-15 Dec 2026),
Analytics track. A liquidity audit, not investment advice.
```

## Checklist sebelum upload

- [ ] Durasi ≤ 3:00, teks terbaca di layar ponsel
- [ ] Tidak ada email, nama berkas pribadi, notifikasi, atau tab lain yang terlihat
- [ ] Tidak ada API key di mana pun (dashboard memang tidak pernah memegang key)
- [ ] Angka di teks = angka snapshot yang sedang tampil
- [ ] Visibilitas: siapa pun yang punya link bisa menonton (YouTube unlisted boleh)
