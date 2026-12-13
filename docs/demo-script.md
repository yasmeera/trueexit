# TrueExit demo script (60 seconds, docs/demo.mp4)

Shot-by-shot narration for the bundled screen recording. Total runtime
60s, well under the 3-minute limit.

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:10 | Hero: FUNNY/SOL pool ($47,433 liquidity), selling $1,000 | "Spot price lies. TrueExit shows what you would actually receive if you sold a long-tail Solana token right now. This $1,000 sell into a $47k pool returns $957 — 4.3% gone to impact." |
| 0:10–0:20 | FONE/SOL pool ($4,474 liquidity), selling $1,000, LIQUIDITY TRAP verdict | "Same $1,000 into a $4,474 pool returns $690. Thirty-one percent evaporates. TrueExit calls it what it is: a liquidity trap." |
| 0:20–0:30 | Liquidity depth curve with the user's dot at 31% | "The depth curve shows impact against sell size, with your exit marked. Right of the 10% line is the trap zone." |
| 0:30–0:40 | Tranche table at 0% recovery, all rows identical | "Splitting the sell into tranches does not help by itself — exactly the same total. We prove it in the test suite and show it instead of hiding it." |
| 0:40–0:50 | Recovery slider at 50%, tranche gains appear | "Tranches only pay if liquidity recovers while you wait. The recovery assumption is a slider, explicit, never hidden." |
| 0:50–1:00 | Hero again | "TrueExit: honest exit numbers for Solana's long tail, powered by CoinGecko and GeckoTerminal data." |

Data shown is the bundled snapshot (31 real Solana pools); live search and
pool-address load fetch fresh GeckoTerminal data in the browser.
