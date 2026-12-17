# Blog posting checklist

1. Copy the right template from this folder: `the-day-template.md` for a Day entry, `conquered-research-template.md` for a weekly research post.
2. Save it under `blog/posts/` as `<YYYY-MM-DD>-<slug>.md`, e.g. `2026-12-19-morning-coffee-and-a-broken-build.md`.
3. Replace every `<placeholder>` and delete its `<!-- ... -->` helper line as you go.
4. Add one entry to `blog/posts/registry.json` with all fields: `title`, `slug` (filename without `.md` and without the date prefix), `date` (`YYYY-MM-DD`), `description`, `tags`, `section`, and `lane` (`day` or `conquered`).
5. Keep `section` to the existing values: `programming`, `fun`, `creative-writing`, or `tea-garden`.
6. The RSS feed updates itself from `registry.json` — no extra step needed.
