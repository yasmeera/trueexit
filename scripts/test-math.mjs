// Unit tests for the constant-product math used in public/index.html.
// Run: node scripts/test-math.mjs
function sellQuote(B, Q, x, fee) {
  const xEff = x * (1 - fee);
  const out = Q * xEff / (B + xEff);
  const spot = Q / B;
  const eff = x > 0 ? out / x : spot;
  return { out, spot, eff, impact: 1 - eff / spot, newB: B + xEff, newQ: Q - out };
}
function maxSellForImpact(B, fee, budget) {
  const f = 1 - fee;
  if (budget <= fee) return 0;
  return B * (f / (1 - budget) - 1) / f;
}
function trancheTotal(B, Q, x, fee, n, recovery) {
  let b = B, q = Q, total = 0;
  const each = x / n;
  for (let i = 0; i < n; i++) {
    const r = sellQuote(b, q, each, fee);
    total += r.out; b = r.newB; q = r.newQ;
    if (i < n - 1 && recovery > 0) { b += (B - b) * recovery; q += (Q - q) * recovery; }
  }
  return total;
}

let pass = 0, fail = 0;
function check(name, got, want, tol = 1e-9) {
  const ok = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want));
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: got ${got}, want ${want}`);
  ok ? pass++ : fail++;
}

// Pool: 1,000,000 tokens / 100 SOL. Spot = 0.0001 SOL per token.
// Sell 10,000 tokens (1% of reserve), no fee:
// out = 100 * 10000 / 1010000 = 0.990099... SOL; impact = 1 - 1/1.01 = 0.990099%
let r = sellQuote(1e6, 100, 1e4, 0);
check('out 1% sell no fee', r.out, 100 * 1e4 / 1010000);
check('impact 1% sell no fee', r.impact, 1 - 1 / 1.01);
check('invariant k preserved', r.newB * r.newQ, 1e6 * 100, 1e-9);

// Sell 100% of reserve (1,000,000 tokens), no fee: out = 50 SOL, impact 50%.
r = sellQuote(1e6, 100, 1e6, 0);
check('out 100% sell', r.out, 50);
check('impact 100% sell', r.impact, 0.5);

// With 0.25% fee, tiny sell impact tends to the fee itself.
r = sellQuote(1e6, 100, 1, 0.0025);
check('tiny sell impact ~= fee', r.impact, 0.0025, 1e-3);

// Max sell for 1% impact, no fee: x = B * 0.01/0.99 = 10101.01 tokens,
// and selling exactly that must produce exactly 1% impact.
let mx = maxSellForImpact(1e6, 0, 0.01);
check('max sell 1% budget', mx, 1e6 * 0.01 / 0.99);
check('impact at max sell = budget', sellQuote(1e6, 100, mx, 0).impact, 0.01);
// With fee: budget 5%, fee 0.25% -> impact at max sell = 5% exactly.
mx = maxSellForImpact(1e6, 0.0025, 0.05);
check('impact at max sell with fee = budget', sellQuote(1e6, 100, mx, 0.0025).impact, 0.05);
// Budget below fee -> 0.
check('budget below fee', maxSellForImpact(1e6, 0.0025, 0.001), 0);

// Tranches with zero recovery and zero fee = single sell (same curve).
check('4 tranches, 0 recovery, 0 fee = single',
  trancheTotal(1e6, 100, 1e5, 0, 4, 0), sellQuote(1e6, 100, 1e5, 0).out);
// With proportional fees and zero recovery, splitting is EXACTLY equal:
// each tranche walks the same curve, so total proceeds are identical.
check('4 tranches with fees, 0 recovery = single',
  trancheTotal(1e6, 100, 1e5, 0.0025, 4, 0), sellQuote(1e6, 100, 1e5, 0.0025).out);
// Full recovery: every tranche sells at the original curve start.
check('4 tranches, 100% recovery',
  trancheTotal(1e6, 100, 1e5, 0, 4, 1), 4 * sellQuote(1e6, 100, 25000, 0).out);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
