# TrueExit

**Spot price lies. What would you actually get if you sold?**

TrueExit is an exit simulator for long-tail Solana tokens. Pick any Solana
pool, enter how much you want to sell, and it shows the real proceeds after
price impact — not the fantasy number the chart price promises — plus the
largest sell that stays cheap and whether splitting the exit into tranches
actually helps (spoiler: only if liquidity recovers while you wait).

- **Live app:** https://yasmeera.github.io/trueexit/
- **Built for:** CoinGecko Long Tail Hackathon — Trading & Financial Markets track
- **Data:** CoinGecko API + GeckoTerminal (CoinGecko's onchain product)

![TrueExit hero](docs/screenshot-1-hero.png)
![A liquidity trap, quantified](docs/screenshot-2-trap.png)
![Tranche strategies with explicit recovery assumption](docs/screenshot-3-tranches.png)

## The problem

On a token with $4,474 of pool liquidity, a position "worth $1,000" at spot
price returns **$690** when sold — 31% evaporates into price impact. Wallets
and charts show spot value; nobody shows exit value. Traders discover the
difference only after signing the swap. TrueExit puts the honest number
first, before the trade.

## Features

1. **Pick a pool three ways** — live search of Solana pools via the
   GeckoTerminal API, paste any pool address, or choose from 31 bundled
   example pools spanning $200–$1M liquidity (snapshot fallback, so the app
   always works even when public APIs rate-limit).
2. **Honest exit quote** — enter the sell in USD, tokens, or % of pool
   reserve; get proceeds (quote token + USD), effective vs spot price,
   price impact %, liquidity and spot price after your sell, and a plain
   verdict: **SAFE EXIT / EXPENSIVE / LIQUIDITY TRAP**. Pool fee is an
   explicit, adjustable assumption (default 0.25%).
3. **Liquidity depth curve** — SVG chart of price impact vs sell size
   (log scale), with your sell marked and the >10% trap zone shaded.
4. **Largest sell that stays cheap** — maximum sell for impact budgets of
   1% / 5% / 10%, solved exactly from the constant-product formula
   (including the fee), not estimated by trial.
5. **At once vs tranches** — 1 / 2 / 4 / 8 tranche strategies with an
   explicit liquidity-recovery slider. The honest insight is built in: with
   0% recovery, splitting returns *exactly* the same total (proven in the
   test suite); tranches only pay if other buyers refill the pool.
6. **Live SOL context** from the CoinGecko API in the header.

## How CoinGecko API is used

CoinGecko data is the core of the product — without it there is no pool, no
reserve, and no quote:

- **GeckoTerminal** (CoinGecko's onchain product) supplies every pool:
  `reserve_in_usd`, base/quote prices, 24h volume, DEX and token metadata,
  via the trending/new/top Solana pool feeds, the pool search endpoint, and
  the pool-by-address endpoint for live lookups in the browser.
- **CoinGecko API** supplies the SOL/USD price and 24h change shown in the
  header and used for USD context (`/simple/price`), refreshed live in the
  browser with a bundled-snapshot fallback.
- The data pipeline (`scripts/fetch-data.mjs`) runs keyless on the public
  endpoints with pacing and 429 backoff, bundles a snapshot across liquidity
  bands, and automatically upgrades to authenticated CoinGecko endpoints
  when `COINGECKO_DEMO_API_KEY` or `COINGECKO_PRO_API_KEY` is provided via
  `.env` (see `.env.example`; no real keys are committed).
- Data attribution to CoinGecko and GeckoTerminal is shown in the app footer,
  where the data is displayed.

## How Solana is used

TrueExit is Solana-native end to end: every pool it simulates is a real
Solana AMM pool (Pump.fun, PumpSwap, Raydium, Meteora, Orca, …), discovered
through GeckoTerminal's Solana network feeds. Each pool links out to its
GeckoTerminal page and its Solscan account page so users can verify the pool
onchain before trusting the simulation. The tool is read-only by design — it
never asks for a wallet connection or signature; it exists to inform the
sell decision *before* any transaction is signed.

## Run it

Zero dependencies. Node ≥ 18 for the dev server and data pipeline.

```bash
npm run dev          # http://localhost:4174
npm run fetch-data   # refresh public/snapshot.json from CoinGecko/GeckoTerminal
npm test             # constant-product math unit tests (13 checks)
```

Optional: copy `.env.example` to `.env` and add a CoinGecko Demo/Pro API key
for higher pipeline rate limits. The app itself is a single static page
(`public/index.html` + `public/snapshot.json`) and can be hosted anywhere.

Deep links: `?pool=<snapshot index>&amount=<n>&unit=usd|token|pct&recovery=<0-100>`.

## Methodology & limitations

- **Model:** constant-product (x·y = k). Effective reserves are derived from
  GeckoTerminal's `reserve_in_usd`: at spot, both sides of a CPAMM pool hold
  equal USD value, so each side is `reserve_in_usd / 2`, converted to token
  units with the pool's base/quote USD prices.
- **Exact for CPAMM venues** (PumpSwap, Raydium AMM, Pump.fun bonding-curve
  style pools are approximated well near spot). **An estimate for
  concentrated-liquidity pools** (Raydium CLMM, Orca Whirlpools, Meteora
  DLMM), where real depth depends on tick/bin distribution that the public
  API does not expose; the UI labels the method and the README says so.
- **Fee** is an assumption (default 0.25%, adjustable) because GeckoTerminal
  does not publish per-pool fees.
- **Not modelled:** other traders moving the pool first, MEV/sandwiching,
  token transfer taxes, and multi-hop routing (a router might split across
  pools and do better). Output is a decision aid, not a quote.
- **Tranche recovery** is a user-set assumption, shown explicitly; at 0%
  recovery the tranche total equals the single-sell total exactly, which the
  app states instead of hiding.
- **Math verification:** `scripts/test-math.mjs` checks 13 known-value cases
  (e.g. selling 1% of a 1,000,000-token / 100 SOL pool returns
  0.990099… SOL at 0.990099% impact; selling 100% of the reserve returns
  exactly half the quote reserve; max-sell solutions reproduce their impact
  budgets exactly). All 13 pass.

## Built during the hackathon

TrueExit was built from scratch during the CoinGecko Long Tail Hackathon
(December 2026) for the Trading & Financial Markets track. It is a separate
project from the same builder's Analytics-track entry.
