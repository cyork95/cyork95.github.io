# York Develops

Personal portfolio and hub site for Cody York — Cloud Data Engineer.

Live at **[yorkdevelops.com](https://yorkdevelops.com)**

---

## Stack

Pure HTML/CSS/JS. No frameworks, no build tools, no npm. Zero dependencies — open any file in a browser or deploy directly to GitHub Pages.

- **Fonts**: Space Grotesk, Inter, and JetBrains Mono — self-hosted Latin WOFF2 files and licenses in `fonts/`
- **Icons**: Inline SVG and Unicode — no icon libraries
- **Analytics**: None. No tracking, no cookies.

---

## Structure

```
/
├── index.html              # Home
├── about/index.html        # About
├── work/index.html         # Work & Skills
├── projects/index.html     # Projects
├── prompt-kitchen/         # The Prompt Kitchen bridge page
│   └── index.html
├── contact/index.html      # Contact
├── css/style.css           # Full design system
├── js/main.js              # Theme toggle, mobile nav, smooth scroll
├── CNAME                   # yorkdevelops.com (GitHub Pages custom domain)
├── sitemap.xml
├── robots.txt
└── README.md
```

---

## Local development

No build step required. Serve the root directory with any static file server:

```bash
# Python 3
python -m http.server 8000

# Node (npx)
npx serve .

# VS Code
# Use the Live Server extension — right-click index.html → Open with Live Server
```

Then open `http://localhost:8000`.

> **Note:** Opening `index.html` directly as a `file://` URL works for most things, but root-relative paths (`/css/style.css`) won't resolve correctly without a server. Use one of the options above.

---

## Deployment (GitHub Pages)

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to `main` branch, root folder
4. Add custom domain: `yorkdevelops.com`
5. Enable **Enforce HTTPS**

The `CNAME` file is already included — GitHub Pages picks it up automatically.

### DNS configuration

At your DNS provider, add:

| Type  | Name | Value                   |
|-------|------|-------------------------|
| A     | @    | 185.199.108.153         |
| A     | @    | 185.199.109.153         |
| A     | @    | 185.199.110.153         |
| A     | @    | 185.199.111.153         |
| CNAME | www  | cyork95.github.io |

---

## Customization

Before deploying, replace these placeholders across all files:

| Placeholder          | Replace with                        |
|----------------------|-------------------------------------|
| `Cody York`        | Your actual name                    |
| `cyork95`  | Your GitHub handle                  |
| `coyofroyo@yorkdevelops.com`     | Your Proton Mail address            |
| `https://www.linkedin.com/in/cody-york-data-engineer/`     | Your LinkedIn profile URL           |

Quick find-and-replace in VS Code: `Ctrl+Shift+H` (Windows) or `Cmd+Shift+H` (Mac).

---

## Features

- **Dark/light mode** — toggles via button, persists in `localStorage`, respects `prefers-color-scheme` on first visit
- **Mobile nav** — hamburger menu with smooth open/close, closes on link click or outside click
- **Smooth scroll** — anchor links scroll smoothly with nav offset
- **Scroll reveal** — elements with `data-reveal` fade in as they enter the viewport
- **Copy buttons** — any element with `data-copy="text"` copies text to clipboard on click
- **No FOUC** — theme applied immediately before DOM ready to prevent flash of wrong theme

---

## The Prompt Kitchen

**[The Prompt Kitchen](https://yorkdevelops.com/prompt-kitchen/)** — a free AI knowledge base for everyday people. Lives in this repo under `prompt-kitchen/`.

---

## License

Content is personal and not licensed for reuse. Code structure is fair game — if the CSS or JS is useful to you, take it.

---

## Consolidation — 2026-10-27

The links page and the blog now live in this repo and are served from here:

- `links/` → https://yorkdevelops.com/links/ (copied byte-for-byte from cyork95/links)
- `blog/` → https://yorkdevelops.com/blog/ (copied byte-for-byte from cyork95/york-develops-blog, 57 posts)

The old `cyork95/links` and `cyork95/york-develops-blog` repos are retained as read-only history. URLs under `/york-develops-blog/` redirect via the stubs in `york-develops-blog/`.

---

## Repository conventions

- **Naming is kebab-case everywhere** — repositories (`york-develops-blog-legacy`), folders and files (`projects/tornado-tracker/`, `blog/posts/registry.json`), blog post slugs, and branches (`phase-3d-career-content`). New repos, pages, files, and posts follow the same rule: lowercase words joined by hyphens — no underscores, no camelCase.
- **Branches** are short-lived and named for the work (`consolidation/phase-1`, `phase-3a-shared-chrome`). They merge into `main` by pull request with a merge commit, and are deleted once the PR is merged.
- **This repo is the YorkDevelops monorepo**: the career site at the root, the link-in-bio page under `links/`, and the blog under `blog/`. Neighbouring project sites on this domain (`wow-anniversary-tracker`, `tos-ai-sim`, `lorerim5-journal`, `wow-forever-command-center`) live in their own repos and are not part of this one.
