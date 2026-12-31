/* ─── Front-matter Parser ────────────────────────────────────── */

function parseFrontMatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };

  const meta = {};
  match[1].split('\n').forEach((line) => {
    const colon = line.indexOf(':');
    if (colon === -1) return;
    const key = line.slice(0, colon).trim();
    let value = line.slice(colon + 1).trim();

    if (value.startsWith('[') && value.endsWith(']')) {
      meta[key] = value.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
    } else {
      meta[key] = value.replace(/^["']|["']$/g, '');
    }
  });

  return { meta, body: match[2] };
}

/* ─── Date Formatter ─────────────────────────────────────────── */

function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/* ─── Render Error ───────────────────────────────────────────── */

function renderError(message) {
  document.getElementById('post-content').innerHTML = `
    <p style="color:var(--text-muted);padding:2rem 0">${message}</p>
    <a href="index.html" class="back-link" style="margin-top:1rem">← Back to all posts</a>`;
  document.title = 'Post Not Found — York Develops';
}

/* ─── Lane Labels ────────────────────────────────────────────── */

const LANE_LABELS = {
  'conquered':  'Conquered',
  'day':        'The Day',
  'loose-ends': 'Loose Ends',
  'off-script': 'Off Script',
  'night-shift':'Night Shift',
  'just-asking':'Just Asking',
};

/* Lanes written by Butler get his disclosure; Cody's lanes get the standard one. */
const BUTLER_LANES = ['off-script', 'night-shift'];
const DISCLOSURE_STANDARD = 'Drafted with an AI assistant from my own notes; edited by me.';
const DISCLOSURE_BUTLER = "Written by Butler, my AI assistant. This lane is his \u2014 I don't edit it.";

/* ─── Main ───────────────────────────────────────────────────── */

const params = new URLSearchParams(window.location.search);
const slug = params.get('slug');

if (!slug) {
  window.location.replace('index.html');
} else {
  fetch(`posts/${slug}.md`)
    .then((res) => {
      if (!res.ok) throw new Error(res.status);
      return res.text();
    })
    .then((raw) => {
      const { meta, body } = parseFrontMatter(raw);

      const title = meta.title || slug;
      const date  = meta.date  || '';
      const tags  = meta.tags  || [];

      document.title = `${title} — York Develops`;

      const headerEl = document.getElementById('post-header');
      const titleEl  = document.getElementById('post-title');
      const dateEl   = document.getElementById('post-date');
      const tagsEl   = document.getElementById('post-tags');
      const laneEl   = document.getElementById('post-lane');

      // Lane kicker, per-post metadata, and the lane-aware disclosure all
      // come from the registry (post files carry no lane field). Front
      // matter is the fallback when the registry entry is missing.
      const setMetaTag = (attr, name, content) => {
        let tag = document.querySelector(`meta[${attr}="${name}"]`);
        if (!tag) {
          tag = document.createElement('meta');
          tag.setAttribute(attr, name);
          document.head.appendChild(tag);
        }
        tag.setAttribute('content', content);
      };
      const applyMetadata = (entry) => {
        const pageTitle = (entry && entry.title) || meta.title || slug;
        const pageDesc = (entry && entry.description) || meta.description || pageTitle;
        document.title = `${pageTitle} — York Develops`;
        setMetaTag('name', 'description', pageDesc);
        setMetaTag('property', 'og:title', pageTitle);
        setMetaTag('property', 'og:description', pageDesc);
        setMetaTag('property', 'og:type', 'article');
      };
      const applyDisclosure = (lane) => {
        if (document.getElementById('post-disclosure')) return;
        const p = document.createElement('p');
        p.className = 'blog-disclosure';
        p.id = 'post-disclosure';
        p.textContent = BUTLER_LANES.includes(lane) ? DISCLOSURE_BUTLER : DISCLOSURE_STANDARD;
        contentEl.insertAdjacentElement('afterend', p);
      };
      fetch('posts/registry.json')
        .then((res) => (res.ok ? res.json() : []))
        .then((posts) => {
          const entry = (posts || []).find((p) => p.slug === slug);
          const lane = (entry && entry.lane) || 'conquered';
          if (laneEl) laneEl.textContent = LANE_LABELS[lane] || LANE_LABELS.conquered;
          applyMetadata(entry);
          applyDisclosure(lane);
        })
        .catch(() => {
          applyMetadata(null);
          applyDisclosure('conquered');
        });

      titleEl.textContent = title;
      dateEl.textContent  = date ? formatDate(date) : '';
      dateEl.setAttribute('datetime', date);

      tagsEl.innerHTML = tags.map((t) => `<a href="index.html?q=${encodeURIComponent(t)}" class="tag">${t}</a>`).join('');
      headerEl.style.display = '';

      const contentEl = document.getElementById('post-content');
      contentEl.innerHTML = marked.parse(body);

      // Execute any script tags in the parsed HTML
      const scripts = contentEl.querySelectorAll('script');
      scripts.forEach((oldScript) => {
        const newScript = document.createElement('script');
        Array.from(oldScript.attributes).forEach((attr) => {
          newScript.setAttribute(attr.name, attr.value);
        });
        newScript.appendChild(document.createTextNode(oldScript.innerHTML));
        oldScript.parentNode.replaceChild(newScript, oldScript);
      });

      // Render LaTeX math with KaTeX after marked.js has built the DOM
      if (typeof renderMathInElement === 'function') {
        renderMathInElement(contentEl, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$',  right: '$',  display: false },
            { left: '\\[', right: '\\]', display: true },
            { left: '\\(', right: '\\)', display: false },
          ],
          throwOnError: false,
        });
      }

    })
    .catch((err) => {
      if (err.message === '404') {
        renderError('Post not found. It may have moved or the link might be wrong.');
      } else {
        renderError('Could not load this post. Make sure you are running from a local server.');
      }
      console.error(err);
    });
}
