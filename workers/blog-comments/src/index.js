// yorkdevelops-blog-comments: likes + moderated comments backend for the blog.
//
// One Worker + one KV namespace (COMMENTS_KV). Every submitted comment
// lands HELD; only approved comments are ever served publicly. Likes are
// anonymous counters; one-per-browser is enforced by a localStorage flag
// on the client, not here.
//
// Mirrors the page-chat house pattern: ES module, strict allowlist CORS,
// JSON-only small bodies, in-isolate best-effort throttle Map, generic
// error shapes that never leak internals.

const ALLOWED_ORIGINS = [
  'https://yorkdevelops.com',
  'https://www.yorkdevelops.com',
  'https://cyork95.github.io',
];

const MAX_BODY_BYTES = 16 * 1024;
const NAME_MAX = 60;
const WEBSITE_MAX = 200;
const BODY_MAX = 1500;
const MAX_URLS = 2;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,199}$/;

// Best-effort per-isolate throttle only: this Map lives inside one
// isolate, so it does not coordinate across Workers. Comment/like abuse
// beyond this is bounded by KV write limits and the client flag.
const COMMENT_WINDOW_MS = 10 * 60 * 1000;
const COMMENT_LIMIT = 5;
const LIKE_WINDOW_MS = 10 * 60 * 1000;
const LIKE_LIMIT = 20;
const hits = new Map();

const THANKS = 'Thanks — comments are reviewed before they appear.';

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(origin, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
  });
}

function originOf(request) {
  return request.headers.get('Origin') || '';
}

function forbidden() {
  return new Response(JSON.stringify({ error: 'Forbidden' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}

function checkLimit(key, limit, windowMs) {
  const now = Date.now();
  const times = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (times.length >= limit) return false;
  times.push(now);
  hits.set(key, times);
  return true;
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

function countUrls(text) {
  const found = String(text).match(/https?:\/\/|www\./gi);
  return found ? found.length : 0;
}

function validWebsite(value) {
  if (!value) return true;
  if (value.length > WEBSITE_MAX) return false;
  return /^https?:\/\/[^/\s]+\.[^/\s]+/.test(value);
}

async function readJson(request, origin) {
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return { error: jsonResponse(origin, 413, { error: 'Body too large' }) };
  }
  try {
    return { data: JSON.parse(raw) };
  } catch {
    return { error: jsonResponse(origin, 400, { error: 'Invalid JSON' }) };
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getIndex(env, slug) {
  try {
    const raw = await env.COMMENTS_KV.get(`s:${slug}`);
    const ids = raw ? JSON.parse(raw) : [];
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

async function putIndex(env, slug, ids) {
  await env.COMMENTS_KV.put(`s:${slug}`, JSON.stringify(ids));
}

// GET /api/comments?slug= — approved only, oldest first.
async function handleListComments(env, origin, url) {
  const slug = (url.searchParams.get('slug') || '').trim();
  if (!SLUG_RE.test(slug)) return jsonResponse(origin, 400, { error: 'Invalid slug' });
  const ids = await getIndex(env, slug);
  const out = [];
  for (const id of ids) {
    let raw = null;
    try {
      raw = await env.COMMENTS_KV.get(`c:${id}`);
    } catch {
      continue;
    }
    if (!raw) continue;
    let comment = null;
    try {
      comment = JSON.parse(raw);
    } catch {
      continue;
    }
    if (comment && comment.status === 'approved') {
      out.push({
        name: comment.name,
        website: comment.website || null,
        body: comment.body,
        ts: comment.ts,
      });
    }
  }
  out.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0));
  return jsonResponse(origin, 200, { slug, comments: out });
}

// POST /api/comments — always lands HELD; honeypot filled → fake success.
async function handlePostComment(env, origin, request) {
  const { data, error } = await readJson(request, origin);
  if (error) return error;

  // Honeypot: pretend success, store nothing.
  if (data && typeof data.honeypot === 'string' && data.honeypot !== '') {
    return jsonResponse(origin, 200, { ok: true, message: THANKS });
  }

  const slug = typeof data?.slug === 'string' ? data.slug.trim() : '';
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  const website = typeof data?.website === 'string' ? data.website.trim() : '';
  const body = typeof data?.body === 'string' ? data.body.trim() : '';

  if (!SLUG_RE.test(slug)) return jsonResponse(origin, 400, { error: 'Invalid slug' });
  if (!name || name.length > NAME_MAX) {
    return jsonResponse(origin, 400, { error: 'Name is required (max 60 chars)' });
  }
  if (!validWebsite(website)) {
    return jsonResponse(origin, 400, { error: 'Website must be an http(s) URL' });
  }
  if (!body || body.length > BODY_MAX) {
    return jsonResponse(origin, 400, { error: 'Comment is required (max 1500 chars)' });
  }
  if (countUrls(body) > MAX_URLS) {
    return jsonResponse(origin, 400, { error: 'Too many links' });
  }

  const ip = clientIp(request);
  if (!checkLimit(`c:${ip}`, COMMENT_LIMIT, COMMENT_WINDOW_MS)) {
    return jsonResponse(origin, 429, { error: 'Too many requests' });
  }

  const id = crypto.randomUUID();
  const comment = { id, slug, name, website: website || null, body, ts: Date.now(), status: 'held' };
  try {
    await env.COMMENTS_KV.put(`c:${id}`, JSON.stringify(comment));
    const ids = await getIndex(env, slug);
    ids.push(id);
    await putIndex(env, slug, ids);
  } catch {
    return jsonResponse(origin, 502, { error: 'Store unavailable' });
  }
  return jsonResponse(origin, 200, { ok: true, message: THANKS });
}

// GET /api/likes?slug=
async function handleGetLikes(env, origin, url) {
  const slug = (url.searchParams.get('slug') || '').trim();
  if (!SLUG_RE.test(slug)) return jsonResponse(origin, 400, { error: 'Invalid slug' });
  let count = 0;
  try {
    const raw = await env.COMMENTS_KV.get(`l:${slug}`);
    count = raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return jsonResponse(origin, 502, { error: 'Store unavailable' });
  }
  return jsonResponse(origin, 200, { slug, count });
}

// POST /api/likes — anonymous increment (one-per-browser lives on the client).
async function handlePostLike(env, origin, request) {
  const { data, error } = await readJson(request, origin);
  if (error) return error;
  const slug = typeof data?.slug === 'string' ? data.slug.trim() : '';
  if (!SLUG_RE.test(slug)) return jsonResponse(origin, 400, { error: 'Invalid slug' });

  const ip = clientIp(request);
  if (!checkLimit(`l:${ip}`, LIKE_LIMIT, LIKE_WINDOW_MS)) {
    return jsonResponse(origin, 429, { error: 'Too many requests' });
  }

  let count = 0;
  try {
    const raw = await env.COMMENTS_KV.get(`l:${slug}`);
    count = (raw ? parseInt(raw, 10) || 0 : 0) + 1;
    await env.COMMENTS_KV.put(`l:${slug}`, String(count));
  } catch {
    return jsonResponse(origin, 502, { error: 'Store unavailable' });
  }
  return jsonResponse(origin, 200, { slug, count });
}

function adminToken(request, data) {
  const header = request.headers.get('Authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  const url = new URL(request.url);
  if (url.searchParams.get('token')) return url.searchParams.get('token');
  if (data && typeof data.token === 'string') return data.token;
  return '';
}

function adminAuthed(request, env, data) {
  if (!env.ADMIN_TOKEN) return false;
  return adminToken(request, data) === env.ADMIN_TOKEN;
}

function adminPage(held) {
  const rows = held
    .map(
      (c) => `<article class="held">
  <p><strong>${escapeHtml(c.name)}</strong> on <code>${escapeHtml(c.slug)}</code> — ${escapeHtml(new Date(c.ts).toISOString())}</p>
  <p>${escapeHtml(c.body)}</p>
  ${c.website ? `<p>Site: ${escapeHtml(c.website)}</p>` : ''}
  <form method="post" action="/api/admin">
    <input type="hidden" name="id" value="${escapeHtml(c.id)}" />
    <input type="hidden" name="token" value="__TOKEN__" />
    <button type="submit" name="action" value="approve">Approve</button>
    <button type="submit" name="action" value="reject">Reject</button>
  </form>
</article>`
    )
    .join('\n');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" />
<title>Comments admin</title>
<style>body{background:#0D1117;color:#E6EDF3;font-family:system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}.held{background:#1C2128;border-radius:8px;padding:1rem;margin:1rem 0}button{background:#00D4AA;border:0;border-radius:6px;padding:.5rem 1rem;margin-right:.5rem;cursor:pointer}button[value=reject]{background:#F59E0B}</style>
</head><body><h1>Held comments (${held.length})</h1>
<p>Approve clearly-fine comments, reject spam, bring Cody only borderline ones.
Paste the admin token into the address bar as <code>?token=…</code>; the page re-renders with action buttons.</p>
${rows || '<p>Nothing held.</p>'}</body></html>`;
}

async function handleAdminGet(env, origin, request) {
  if (!adminAuthed(request, env, null)) {
    return new Response('Unauthorized', { status: 401 });
  }
  // KV has no query API: scan comment keys. Fine at this volume.
  let held = [];
  try {
    let cursor = undefined;
    const ids = [];
    do {
      const page = await env.COMMENTS_KV.list({ prefix: 'c:', cursor });
      for (const key of page.keys || []) ids.push(key.name);
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    for (const name of ids) {
      const raw = await env.COMMENTS_KV.get(name);
      if (!raw) continue;
      const c = JSON.parse(raw);
      if (c && c.status === 'held') held.push(c);
    }
  } catch {
    return new Response('Store unavailable', { status: 502 });
  }
  held.sort((a, b) => a.ts - b.ts);
  const token = adminToken(request, null);
  const page = adminPage(held).replaceAll('__TOKEN__', escapeHtml(token));
  return new Response(page, { headers: { 'Content-Type': 'text/html;charset=utf-8' } });
}

async function handleAdminPost(env, origin, request) {
  const contentType = request.headers.get('Content-Type') || '';
  let data = null;
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const form = await request.formData();
    data = Object.fromEntries(form.entries());
  } else {
    const parsed = await readJson(request, origin);
    if (parsed.error) return parsed.error;
    data = parsed.data;
  }
  if (!adminAuthed(request, env, data)) {
    return jsonResponse(origin, 403, { error: 'Forbidden' });
  }
  const action = data?.action;
  const id = data?.id;
  if ((action !== 'approve' && action !== 'reject') || typeof id !== 'string' || !id) {
    return jsonResponse(origin, 400, { error: 'action must be approve|reject with an id' });
  }
  let comment = null;
  try {
    const raw = await env.COMMENTS_KV.get(`c:${id}`);
    if (!raw) return jsonResponse(origin, 404, { error: 'Not found' });
    comment = JSON.parse(raw);
  } catch {
    return jsonResponse(origin, 502, { error: 'Store unavailable' });
  }
  comment.status = action === 'approve' ? 'approved' : 'rejected';
  try {
    await env.COMMENTS_KV.put(`c:${id}`, JSON.stringify(comment));
  } catch {
    return jsonResponse(origin, 502, { error: 'Store unavailable' });
  }
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const token = encodeURIComponent(adminToken(request, data));
    return Response.redirect(new URL(`/api/admin?token=${token}`, request.url).toString(), 303);
  }
  return jsonResponse(origin, 200, { ok: true, id, status: comment.status });
}

export default {
  async fetch(request, env) {
    const origin = originOf(request);
    const url = new URL(request.url);

    // Admin routes authenticate with the secret token instead of the
    // origin allowlist: the admin HTML form POSTs from the Worker itself.
    if (url.pathname !== '/api/admin' && !ALLOWED_ORIGINS.includes(origin)) {
      return forbidden();
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === '/api/comments' && request.method === 'GET') {
      return handleListComments(env, origin, url);
    }
    if (url.pathname === '/api/comments' && request.method === 'POST') {
      return handlePostComment(env, origin, request);
    }
    if (url.pathname === '/api/likes' && request.method === 'GET') {
      return handleGetLikes(env, origin, url);
    }
    if (url.pathname === '/api/likes' && request.method === 'POST') {
      return handlePostLike(env, origin, request);
    }
    if (url.pathname === '/api/admin' && request.method === 'GET') {
      return handleAdminGet(env, origin, request);
    }
    if (url.pathname === '/api/admin' && request.method === 'POST') {
      return handleAdminPost(env, origin, request);
    }
    return jsonResponse(origin, 404, { error: 'Not found' });
  },
};
