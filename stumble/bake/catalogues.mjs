// Stumble bake — Action B (Deep Catalogues). Builds/maintains the big static pools.
// Zero dependencies; runs on Node 18+ (global fetch).
// xkcd tops up (only numbers newer than the stored max); the rest rebuild fully.
// Usage from repo root: node stumble/bake/catalogues.mjs
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'stumble', 'baked');
mkdirSync(OUT, { recursive: true });

const out = (name, obj) => {
  const p = join(OUT, name);
  writeFileSync(p, JSON.stringify(obj) + '\n');
  console.log(`wrote ${name}: ${obj.items.length} items`);
  return p;
};
const read = (name) => {
  try { return JSON.parse(readFileSync(join(OUT, name), 'utf8')); } catch { return null; }
};
async function get(url, tries = 3, timeoutMs = 30000) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { last = e; await new Promise(r => setTimeout(r, 800 * (i + 1))); }
  }
  throw last;
}
async function pool(urls, limit, fn) {
  const out = [];
  let i = 0;
  const workers = Array.from({ length: limit }, async () => {
    while (i < urls.length) { const u = urls[i++]; const v = await fn(u); if (v !== undefined) out.push(v); }
  });
  await Promise.all(workers);
  return out;
}

// ---- 4. xkcd → xkcd.json (whole archive index; top-up by stored max)
async function xkcd() {
  const latest = await get('https://xkcd.com/info.0.json');
  const maxRemote = latest.num;
  const prev = read('xkcd.json');
  const have = new Map((prev?.items || []).map(c => [c.num, c]));
  const from = prev ? prev.max + 1 : 1;
  console.log(`xkcd: latest #${maxRemote}, fetching #${from}..#${maxRemote} (${have.size} already stored)`);
  const nums = [];
  for (let n = from; n <= maxRemote; n++) nums.push(n);
  const fresh = await pool(nums, 8, async (n) => {
    if (n === 404) return undefined; // the missing comic
    const c = await get(`https://xkcd.com/${n}/info.0.json`).catch(() => null);
    if (!c || !c.img) return undefined;
    return { num: c.num, title: c.title, alt: c.alt, img: c.img, url: `https://xkcd.com/${c.num}/` };
  });
  for (const c of fresh) have.set(c.num, c);
  const items = [...have.values()].sort((a, b) => a.num - b.num);
  out('xkcd.json', { source: 'xkcd', baked_at: new Date().toISOString(), max: maxRemote, items });
}

// ---- 5. Art Institute of Chicago → aic.json (~1000 artworks with images)
async function aic() {
  const items = [];
  let page = 1;
  while (items.length < 1000) {
    const d = await get(`https://api.artic.edu/api/v1/artworks?page=${page}&limit=100&fields=id,title,artist_title,date_display,image_id`);
    const rows = d?.data || [];
    if (!rows.length) break;
    for (const a of rows) {
      if (items.length >= 1000) break;
      if (!a?.image_id) continue;
      items.push({
        id: a.id, title: a.title || 'Untitled', artist: a.artist_title || null,
        date: a.date_display || null,
        image: `https://www.artic.edu/iiif/2/${a.image_id}/full/843,/0/default.jpg`,
        url: `https://www.artic.edu/artworks/${a.id}`,
      });
    }
    page++;
  }
  out('aic.json', { source: 'artic', baked_at: new Date().toISOString(), items });
}

// ---- 6. Gutendex → gutendex.json (~1000 books by download count)
async function gutendex() {
  const items = [];
  let url = 'https://gutendex.com/books/?sort=popular';
  while (url && items.length < 1000) {
    // One middle page is pathologically slow server-side (~70s+); be patient.
    const d = await get(url, 3, 150000);
    for (const b of d?.results || []) {
      if (items.length >= 1000) break;
      items.push({
        id: b.id, title: b.title,
        authors: (b.authors || []).map(a => a.name).filter(Boolean),
        cover: (b.formats && b.formats['image/jpeg']) || null,
        url: `https://www.gutenberg.org/ebooks/${b.id}`,
      });
    }
    url = d?.next || null;
  }
  out('gutendex.json', { source: 'gutendex', baked_at: new Date().toISOString(), items });
}

// ---- 7. PunkAPI → REMOVED Dec 23, 2026 (verify-or-drop).
// api.punkapi.com/v2 was decommissioned (DNS NXDOMAIN / connection refused;
// no working keyless endpoint; the v3 replacement needs an API key). The beer
// well is skipped until a keyless source exists — do NOT re-add without one.

// ---- 8. Fruityvice → fruityvice.json (every fruit, one call)
async function fruityvice() {
  const rows = await get('https://www.fruityvice.com/api/fruit/all');
  const items = (rows || []).filter(f => f && f.name).map(f => ({
    name: f.name, family: f.family || null,
    nutrition: {
      calories: f.nutritions?.calories ?? null, sugar: f.nutritions?.sugar ?? null,
      protein: f.nutritions?.protein ?? null, carbohydrates: f.nutritions?.carbohydrates ?? null,
      fat: f.nutritions?.fat ?? null,
    },
  }));
  if (!items.length) throw new Error('fruityvice: empty');
  out('fruityvice.json', { source: 'fruityvice', baked_at: new Date().toISOString(), items });
}

const failures = [];
for (const [name, job] of [['xkcd', xkcd], ['aic', aic], ['gutendex', gutendex], ['fruityvice', fruityvice]]) {
  try { console.log(`--- ${name} ---`); await job(); }
  catch (e) { console.log(`${name} FAILED: ${e.message}`); failures.push(name); }
}
if (failures.length) { console.log('failures: ' + failures.join(', ')); process.exitCode = 1; }
else console.log('catalogue bake done');
