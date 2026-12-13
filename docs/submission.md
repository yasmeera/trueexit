# Superteam Earn submission draft — CoinGecko Long Tail, Trading & Financial Markets track

**Project name:** TrueExit

**One-line pitch (form field "Project name and one-line pitch"):**
```
TrueExit — spot price lies: see what you would actually receive if you sold a long-tail Solana token, with price impact, max safe sell size, and tranche strategy, powered by CoinGecko data.
```

**Description:**
On a token with $4,474 of pool liquidity, a position "worth $1,000" at spot price returns $690 when sold — 31% evaporates into price impact, and traders only find out after signing. TrueExit is an exit simulator for Solana's long tail: pick any Solana pool (live GeckoTerminal search, paste a pool address, or 31 bundled example pools from $200 to $1M liquidity), enter a sell in USD, tokens, or % of reserve, and get the honest number — proceeds, effective vs spot price, price impact, post-trade liquidity, and a SAFE EXIT / EXPENSIVE / LIQUIDITY TRAP verdict. A depth curve plots impact vs sell size with your exit marked; a table solves the largest sell that stays under 1%/5%/10% impact exactly from the constant-product formula; and a tranche comparison (1/2/4/8) with an explicit liquidity-recovery slider teaches the uncomfortable truth most tools hide: splitting a sell returns exactly the same total unless liquidity recovers while you wait. CoinGecko/GeckoTerminal data drives everything, methodology and CLMM limits are labelled honestly, and the math is unit-tested (13 known-value checks).

**Track fit:** Trading & Financial Markets — a position-exit and sizing tool for traders in long-tail Solana markets, exactly the "tools for sizing and managing positions" the track asks for. Solana integration is native: real Solana AMM pools with GeckoTerminal/Solscan verification links, read-only by design.

**Links (form fields, paste without the https:// prefix — the form adds it):**
- Link to Your Submission: `yasmeera.github.io/trueexit/`
- Public GitHub repository: `github.com/yasmeera/trueexit`
- Demo video (≤3 min): `docs/demo.mp4` in repo — upload to X/YouTube/Loom first, paste that link
- Tweet Link: (same X post as the demo video, if posted on X)
- Team members' X handles: `@Loxoury1`

**Form field "What role does Coingecko API play in your project?":**
```
CoinGecko data is the core of the product. GeckoTerminal, CoinGecko's onchain product, supplies every pool TrueExit simulates: reserve_in_usd, base/quote prices, 24h volume, DEX and token metadata, via the trending/new/top Solana pool feeds, live pool search, and pool-by-address lookup in the browser. The CoinGecko API supplies the live SOL/USD price and 24h change in the header. The data pipeline runs keyless on the public endpoints with pacing and 429 backoff, bundles a 31-pool snapshot across liquidity bands so the app always loads, and automatically upgrades to authenticated CoinGecko endpoints when a Demo/Pro key is provided via .env. Without CoinGecko data there is no pool, no reserve, and no exit quote.
```

**Form field "How does your project use Solana?":**
```
TrueExit is Solana-native: every simulated pool is a real Solana AMM pool (Pump.fun, PumpSwap, Raydium, Meteora, Orca) discovered through GeckoTerminal's Solana network feeds, and each pool links to its GeckoTerminal page and Solscan account page for onchain verification. It is read-only by design — no wallet connection or signature — because its job is to inform the sell decision before any transaction is signed.
```

**Form field "Any feedback on building with Coingecko API?" (optional):**
```
GeckoTerminal's public API was easy to build on; reserve_in_usd plus base/quote prices are enough to derive effective CPAMM reserves. Two wishes: per-pool fee tiers and CLMM tick/bin depth would make exit quotes exact for concentrated-liquidity pools instead of estimates. Keyless rate limits need pacing; a Demo key path via .env is supported in the repo.
```

**Form field "Anything Else?" (optional):**
```
How to run: npm run dev (zero dependencies, Node 18+), then open http://localhost:4174. Refresh data with npm run fetch-data; verify the math with npm test (13 known-value checks). Methodology and constant-product limits (CLMM pools are estimates) are documented in the README and in-app.
```

**How to run:** `npm run dev` (zero dependencies, Node ≥18), then open http://localhost:4174.
