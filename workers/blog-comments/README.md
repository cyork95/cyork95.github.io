# Blog comments + likes Worker for yorkdevelops.com

One small Cloudflare Worker + one KV namespace (`COMMENTS_KV`) behind the
blog's post pages: anonymous per-browser likes, and comments that always
land HELD until approved. Mirrors the page-chat house pattern (ES module,
strict allowlist CORS, JSON-only small bodies, in-isolate throttle Map,
generic error shapes).

## Store

KV keys:

- `c:<uuid>` — one comment: `{id, slug, name, website, body, ts, status}`.
  Status is `held`, `approved`, or `rejected`.
- `s:<slug>` — JSON array of comment ids for the slug (intake index).
- `l:<slug>` — like count for the slug.

## Endpoints (all JSON except /api/admin GET)

- `GET /api/comments?slug=` → approved comments, oldest first.
- `POST /api/comments` `{slug, name, website?, body, honeypot?}` → always
  HELD with a neutral thanks; a filled honeypot fakes success and stores
  nothing. Caps: name ≤ 60, website ≤ 200 and http(s), body ≤ 1500, at
  most 2 URLs anywhere. 5 comments / 10 min per IP.
- `GET /api/likes?slug=` → `{slug, count}`.
- `POST /api/likes` `{slug}` → increments, returns the count. 20 / 10 min
  per IP. One-per-browser is the client's localStorage flag, not this.
- `GET /api/admin?token=…` → minimal HTML page listing held comments with
  approve/reject buttons. Needs the admin token; without it, 401.
- `POST /api/admin` `{token, action: approve|reject, id}` (or the admin
  form) → flips the comment status.

CORS allowlist: `https://yorkdevelops.com`,
`https://www.yorkdevelops.com`, `https://cyork95.github.io`. Everything
else gets 403 on the public routes. Admin routes authenticate with the
secret token (the admin form POSTs from the Worker itself).

## Deploy

```bash
wrangler kv namespace create COMMENTS_KV
# paste the id into wrangler.toml, then:
wrangler secret put ADMIN_TOKEN
npx wrangler deploy
```

Authenticated by a `CLOUDFLARE_API_TOKEN` env var (wrangler reads it
automatically). The admin token is a Worker secret — it is never
committed. Retrieve or rotate it in the Cloudflare dashboard
(Workers & Pages → this Worker → Settings → Variables) or with
`wrangler secret put ADMIN_TOKEN`.

## Rails

- No comment appears publicly without an approve action in /api/admin.
- Bodies render as plain text: the post page sets `textContent` only
  (line breaks via CSS), and the admin page escapes every field.
- Rate limits are best-effort per isolate; KV write limits backstop them.
- Failures are generic (400/401/403/404/429/502) — no internals leak.
