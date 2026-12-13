// TrueExit data pipeline.
// Pulls Solana pools from GeckoTerminal (CoinGecko's onchain product) and the
// SOL price from the CoinGecko API, then writes a bundled snapshot so the app
// always works even when the public APIs rate-limit.
//
// Optional keys (never commit real keys): put COINGECKO_DEMO_API_KEY or
// COINGECKO_PRO_API_KEY in .env — see .env.example. Keyless public endpoints
// are used otherwise.
import { writeFile, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// tiny .env loader (zero dependency)
try {
  const env = await readFile(join(root, '.env'), 'utf8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* no .env — keyless mode */ }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;

async function getJSON(url, headers = {}) {
  for (let attempt = 0; attempt < 4; attempt++) {
    calls++;
    const res = await fetch(url, { headers: { accept: 'application/json', ...headers } });
    if (res.status === 429) { await sleep(4000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.json();
  }
  throw new Error(`rate-limited: ${url}`);
}

function cgHeaders() {
  if (process.env.COINGECKO_PRO_API_KEY) return { 'x-cg-pro-api-key': process.env.COINGECKO_PRO_API_KEY };
  if (process.env.COINGECKO_DEMO_API_KEY) return { 'x-cg-demo-api-key': process.env.COINGECKO_DEMO_API_KEY };
  return {};
}
function cgBase() {
  return process.env.COINGECKO_PRO_API_KEY
    ? 'https://pro-api.coingecko.com/api/v3'
    : 'https://api.coingecko.com/api/v3';
}

const GT = 'https://api.geckoterminal.com/api/v2';

function normalizePool(p, included = []) {
  const a = p.attributes;
  const rel = p.relationships || {};
  const find = (id) => included.find((i) => i.id === id);
  const base = find(rel.base_token?.data?.id);
  const quote = find(rel.quote_token?.data?.id);
  const dex = find(rel.dex?.data?.id);
  const reserveUsd = Number(a.reserve_in_usd || 0);
  const baseUsd = Number(a.base_token_price_usd || 0);
  const quoteUsd = Number(a.quote_token_price_usd || 0);
  if (!reserveUsd || !baseUsd || !quoteUsd) return null;
  // Effective constant-product reserves: at spot, both sides of a CPAMM pool
  // hold equal USD value, so each side is reserve_in_usd / 2.
  return {
    address: a.address,
    name: a.name,
    baseSymbol: base?.attributes?.symbol || a.name.split(' / ')[0],
    quoteSymbol: quote?.attributes?.symbol || a.name.split(' / ')[1] || 'SOL',
    baseAddress: base?.attributes?.address || null,
    quoteAddress: quote?.attributes?.address || null,
    dex: dex?.attributes?.name || rel.dex?.data?.id || 'unknown',
    reserveUsd,
    basePriceUsd: baseUsd,
    quotePriceUsd: quoteUsd,
    baseReserve: (reserveUsd / 2) / baseUsd,
    quoteReserve: (reserveUsd / 2) / quoteUsd,
    fdvUsd: Number(a.fdv_usd || 0) || null,
    volume24hUsd: Number(a.volume_usd?.h24 || 0),
    poolCreatedAt: a.pool_created_at || null,
  };
}

async function fetchPools(path) {
  const data = await getJSON(`${GT}${path}`);
  return (data.data || []).map((p) => normalizePool(p, data.included || [])).filter(Boolean);
}

const byAddress = new Map();
for (const path of [
  '/networks/solana/trending_pools?page=1&include=base_token,quote_token,dex',
  '/networks/solana/new_pools?page=1&include=base_token,quote_token,dex',
  '/networks/solana/new_pools?page=2&include=base_token,quote_token,dex',
  '/networks/solana/pools?page=1&include=base_token,quote_token,dex',
]) {
  try {
    for (const pool of await fetchPools(path)) byAddress.set(pool.address, pool);
  } catch (e) { console.warn('skip', path, e.message); }
  await sleep(1300); // pace public API
}

// Keep a spread of liquidity bands so the demo shows deep pools AND traps.
const all = [...byAddress.values()].sort((a, b) => b.reserveUsd - a.reserveUsd);
const bands = [
  all.filter((p) => p.reserveUsd >= 500_000).slice(0, 6),
  all.filter((p) => p.reserveUsd >= 50_000 && p.reserveUsd < 500_000).slice(0, 8),
  all.filter((p) => p.reserveUsd >= 5_000 && p.reserveUsd < 50_000).slice(0, 8),
  all.filter((p) => p.reserveUsd >= 500 && p.reserveUsd < 5_000).slice(0, 8),
  all.filter((p) => p.reserveUsd < 500).slice(0, 4),
];
const pools = [...new Map(bands.flat().map((p) => [p.address, p])).values()];

let sol = null;
try {
  const price = await getJSON(
    `${cgBase()}/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`,
    cgHeaders(),
  );
  sol = { usd: price.solana.usd, change24h: price.solana.usd_24h_change };
} catch (e) { console.warn('SOL price failed', e.message); }

const snapshot = {
  generatedAt: new Date().toISOString(),
  source: 'GeckoTerminal (CoinGecko onchain) + CoinGecko API',
  sol,
  pools,
};
await writeFile(join(root, 'public/snapshot.json'), JSON.stringify(snapshot, null, 1));
console.log(`snapshot: ${pools.length} pools, SOL $${sol?.usd}, ${calls} API calls`);
