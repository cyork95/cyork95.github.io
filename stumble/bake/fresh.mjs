// Stumble bake — Action A (Fresh). Pulls changing content into stumble/baked/*.json.
// Zero dependencies; runs on Node 18+ (global fetch).
// Env: MARKETSTACK_KEY (optional — skipped silently when absent),
//      NASA_KEY (optional — falls back to DEMO_KEY).
// Usage from repo root: node stumble/bake/fresh.mjs
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'stumble', 'baked');
mkdirSync(OUT, { recursive: true });

const out = (name, obj) => {
  writeFileSync(join(OUT, name), JSON.stringify(obj) + '\n');
  console.log(`wrote ${name}: ${obj.items.length} items`);
};
const read = (name) => {
  try { return JSON.parse(readFileSync(join(OUT, name), 'utf8')); } catch { return null; }
};
const ageHrs = (iso) => (Date.now() - new Date(iso).getTime()) / 3600000;
const get = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return r.json();
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
// GET with retries for rate-limited APIs (429/503 or "Rate exceeded" text).
// Returns { json } on success, { rateLimited: true } when the API says slow down.
const getPatient = async (url, tries = 3) => {
  for (let i = 0; i < tries; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
    const text = await r.text();
    if (r.status === 429 || r.status === 503 || /rate exceeded|over_rate_limit/i.test(text)) {
      // Cap the wait: a runaway Retry-After (hours) must not stall an Action run.
      const wait = Math.min(parseInt(r.headers.get('retry-after'), 10) * 1000 || 0, 60000) || (5000 * (i + 1));
      console.log(`rate-limited, waiting ${Math.round(wait / 1000)}s (${url.slice(0, 80)}…)`);
      await sleep(wait);
      continue;
    }
    if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
    try { return { json: JSON.parse(text) }; } catch { return { text }; }
  }
  return { rateLimited: true };
};

// ---- 1. Marketstack → stocks.json (skipped silently + successfully without a key)
const TICKERS = ['AAPL','MSFT','NVDA','AMZN','GOOGL','META','TSLA','AVGO','COST','NFLX',
  'AMD','TXN','QCOM','HON','AMGN','UNH','JNJ','XOM','JPM','V','MA','PG','DIS','KO',
  'PFE','MRK','WMT','HD','MCD','NKE','SBUX','T','VZ','INTC','ORCL','CRM','ADBE',
  'SHOP','SQ','PYPL','UBER'];
async function marketstack() {
  const key = process.env.MARKETSTACK_KEY;
  if (!key) { console.log('marketstack: no key — skipping'); return; }
  const prev = read('stocks.json');
  if (prev && ageHrs(prev.baked_at) < 5 * 24) { console.log('marketstack: stored file fresh — skipping'); return; }
  const d = await get(`http://api.marketstack.com/v1/eod?access_key=${key}&symbols=${TICKERS.join(',')}`);
  const items = (d.data || []).filter(x => x && x.symbol && x.close != null).map(x => ({
    symbol: x.symbol, name: x.name || null, close: x.close, date: (x.date || '').slice(0, 10),
  }));
  if (!items.length) throw new Error('marketstack: no usable rows');
  out('stocks.json', { source: 'marketstack', baked_at: new Date().toISOString(), items });
}

// ---- 2. NASA APOD → apod.json (rolling ~30 days, images only)
function dayStr(n) {
  const d = new Date(Date.now() - n * 86400000);
  const z = (x) => (x < 10 ? '0' : '') + x;
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
async function apod() {
  const key = process.env.NASA_KEY || 'DEMO_KEY';
  const prev = read('apod.json');
  const have = new Map((prev?.items || []).map(a => [a.date, a]));
  const want = [];
  for (let n = 0; n < 30; n++) { const ds = dayStr(n); if (!have.has(ds)) want.push(ds); }
  console.log(`apod: ${want.length} days to fetch (${have.size} already stored)`);
  for (const ds of want) {
    try {
      const res = await getPatient(`https://api.nasa.gov/planetary/apod?api_key=${key}&date=${ds}`);
      if (res.rateLimited) { console.log(`apod: ${ds} rate-limited — stopping this run`); break; }
      const a = res.json;
      if (a.media_type === 'image' && a.url) {
        have.set(ds, {
          date: ds, title: a.title || 'Untitled',
          explanation: (a.explanation || '').replace(/\s+/g, ' ').trim().slice(0, 300),
          image: a.hdurl || a.url,
        });
      }
    } catch (e) { console.log(`apod: ${ds} missed (${e.message})`); }
  }
  const items = [...have.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!items.length) { console.log('apod: empty pool — keeping previous file, writing nothing'); return; }
  out('apod.json', { source: 'nasa-apod', baked_at: new Date().toISOString(), items });
}

// ---- 3. arXiv → arxiv.json (newest 50 per category, refresh ≤ every 20h)
const ARXIV_CATS = ['cs.AI', 'cs.LG', 'astro-ph.GA'];
function parseAtom(xml, cat) {
  const items = [];
  const entries = xml.split('<entry>').slice(1);
  for (const e of entries) {
    const body = e.split('</entry>')[0];
    const grab = (tag) => {
      const m = body.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
      return m ? m[1].replace(/\s+/g, ' ').trim() : '';
    };
    const id = grab('id');
    if (!id) continue;
    items.push({
      id: id.split('/abs/')[1] || id, title: grab('title'),
      summary: grab('summary').slice(0, 280), published: grab('published').slice(0, 10),
      url: `https://arxiv.org/abs/${id.split('/abs/')[1] || id}`, category: cat,
    });
  }
  return items;
}
async function arxiv() {
  const prev = read('arxiv.json');
  if (prev && ageHrs(prev.baked_at) < 20) { console.log('arxiv: stored file fresh — skipping'); return; }
  const items = [];
  for (const cat of ARXIV_CATS) {
    const res = await getPatient(
      `https://export.arxiv.org/api/query?search_query=cat:${cat}&start=0&max_results=50&sortBy=submittedDate&sortOrder=descending`, 4);
    if (!res.text) { console.log(`arxiv: ${cat} rate-limited — skipping category this run`); continue; }
    items.push(...parseAtom(res.text, cat));
    await sleep(5000); // arXiv asks for a few seconds between requests
  }
  if (!items.length) throw new Error('arxiv: no papers parsed');
  out('arxiv.json', { source: 'arxiv', baked_at: new Date().toISOString(), items });
}

const failures = [];
for (const [name, job] of [['marketstack', marketstack], ['apod', apod], ['arxiv', arxiv]]) {
  try { console.log(`--- ${name} ---`); await job(); }
  catch (e) { console.log(`${name} FAILED: ${e.message}`); failures.push(name); }
}
if (failures.length) { console.log('failures: ' + failures.join(', ')); process.exitCode = 1; }
else console.log('fresh bake done');
