/* ─── Prompt Kitchen shared helpers ────────────────────────────
   Favorites + votes use the exact localStorage contracts of the old
   Prompt Kitchen site so returning visitors keep their saved data:
   - favorites: key 'pk-favorites', value {<slug>: {title, category, url}}
   - votes:     key `pk-votes-<slug>`, value JSON array of
                'fire' | 'chef' | 'star'
------------------------------------------------------------------- */

'use strict';

/* ─── Front-matter ─────────────────────────────────────────────── */

function stripFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return raw;
  return match[2];
}

/* ─── HTML escaping (mirrors the old site's escapeHTML util) ──── */

function escapeHTML(str) {
  if (str === undefined || str === null) return '';
  return String(str).replace(/[&<>'"]/g, (tag) => {
    const chars = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    };
    return chars[tag] || tag;
  });
}

/* ─── Difficulty labels (copied from the old recipe page) ──────── */

const DIFFICULTY_LABELS = {
  'beginner': '🌱 Beginner',
  'home-cook': '🍳 Home Cook',
  'sous-chef': '🔪 Sous Chef',
};

function difficultyLabel(difficulty) {
  return DIFFICULTY_LABELS[difficulty] || difficulty || '';
}

/* ─── Favorites ────────────────────────────────────────────────── */

const FAVORITES_KEY = 'pk-favorites';

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) ?? '{}') || {};
  } catch {
    return {};
  }
}

function saveFavorites(favs) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favs));
}

function isFavorite(slug) {
  return Boolean(getFavorites()[slug]);
}

/* Toggle a favorite. Returns true when the recipe is now saved. */
function toggleFavorite(slug, meta) {
  const favs = getFavorites();
  const saved = !favs[slug];
  if (saved) {
    favs[slug] = {
      title: meta.title,
      category: meta.category,
      url: meta.url,
    };
  } else {
    delete favs[slug];
  }
  saveFavorites(favs);
  return saved;
}

/* ─── Votes ────────────────────────────────────────────────────── */

function votesKey(recipeId) {
  return `pk-votes-${recipeId}`;
}

function getMyVotes(recipeId) {
  try {
    const raw = JSON.parse(localStorage.getItem(votesKey(recipeId)) ?? '[]');
    return new Set(Array.isArray(raw) ? raw : []);
  } catch {
    return new Set();
  }
}

function saveMyVotes(recipeId, votes) {
  const arr = Array.isArray(votes) ? votes : [...votes];
  localStorage.setItem(votesKey(recipeId), JSON.stringify(arr));
}

/* ─── Copy buttons for prompt blocks ───────────────────────
   Appends a Copy button to every <pre> in a container. Uses the
   async Clipboard API with a textarea + execCommand fallback. */

/* Payload for a prompt block, excluding the copy button itself.
   Prefer the <code> child's text when present; otherwise clone the
   <pre> and strip any copy buttons from the clone. */
function copySourceText(pre) {
  const code = pre.querySelector('code');
  if (code) {
    return code.innerText !== undefined ? code.innerText : code.textContent;
  }
  const clone = pre.cloneNode(true);
  clone.querySelectorAll('.pk-copy-btn').forEach((b) => b.remove());
  return clone.innerText !== undefined ? clone.innerText : clone.textContent;
}

/* Shared Copy-button factory: one .pk-copy-btn wired to the async
   Clipboard API with a textarea + execCommand fallback. */
function makeCopyButton(getText) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pk-copy-btn';
  btn.textContent = 'Copy';
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const text = getText();
    const markCopied = () => {
      btn.textContent = 'Copied \u2713';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
    };
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (!ok) throw new Error('execCommand returned false');
        markCopied();
      } catch (_) {
        btn.textContent = 'Copy';
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied, fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
  return btn;
}

function addCopyButtons(container) {
  if (!container || !container.querySelectorAll) return;
  container.querySelectorAll('pre').forEach((pre) => {
    if (pre.querySelector('.pk-copy-btn')) return;
    pre.appendChild(makeCopyButton(() => copySourceText(pre)));
  });
}

/* Body-level Copy button for prompt views whose rendered body holds
   no <pre> (e.g. Meal Prep system prompts): one Copy button for the
   whole body text. No-op when a button or a <pre> is already present
   (the <pre> case is handled by addCopyButtons instead). */
/* Wrap rendered prose tables in a horizontal scroll container so
   wide tables scroll sideways on phones instead of squeezing. */
function wrapProseTables(container) {
  if (!container || !container.querySelectorAll) return;
  container.querySelectorAll('table').forEach((table) => {
    if (table.parentElement && table.parentElement.classList.contains('pk-table-scroll')) return;
    const wrap = document.createElement('div');
    wrap.className = 'pk-table-scroll';
    table.replaceWith(wrap);
    wrap.appendChild(table);
  });
}

function addBodyCopyButton(container) {
  if (!container || !container.querySelectorAll) return;
  if (container.querySelector('.pk-copy-btn')) return;
  if (container.querySelector('pre')) {
    addCopyButtons(container);
    return;
  }
  container.classList.add('pk-copy-scope');
  container.appendChild(makeCopyButton(() => {
    const clone = container.cloneNode(true);
    clone.querySelectorAll('.pk-copy-btn').forEach((b) => b.remove());
    return clone.innerText !== undefined ? clone.innerText : clone.textContent;
  }));
}

/* ─── Recipe browse card (shared) ────────────────────────────
   Single definition of the browse card, used by the Recipe Book
   and by Related Recipes on recipe pages, so the markup and the
   heart-button wiring stay identical in both places. */

function recipeCard(recipe) {
  const slug = encodeURIComponent(recipe.slug);
  const tags = (recipe.tags || []).slice(0, 3)
    .map((t) => `<span class="pk-recipe-card__tag">${escapeHTML(t)}</span>`)
    .join('');
  return `
    <a class="pk-recipe-card" href="recipe.html?slug=${slug}"
      data-category="${escapeHTML(recipe.category || '')}"
      data-difficulty="${escapeHTML(recipe.difficulty || '')}"
      data-title="${escapeHTML((recipe.title || '').toLowerCase())}"
      data-tags="${escapeHTML((recipe.tags || []).join(' ').toLowerCase())}"
      data-teaser="${escapeHTML((recipe.teaser || '').toLowerCase())}">
      <div class="pk-recipe-card__meta">
        <span class="pk-recipe-card__category">${escapeHTML(recipe.category)}</span>
        <span class="pk-recipe-card__difficulty">${escapeHTML(difficultyLabel(recipe.difficulty))}</span>
      </div>
      <h3>${recipe.community ? '<span title="Community Recipe">👵</span>' : ''}${escapeHTML(recipe.title)}</h3>
      <p class="pk-recipe-card__teaser">${escapeHTML(recipe.teaser)}</p>
      ${tags ? `<div class="pk-recipe-card__tags">${tags}</div>` : ''}
      <div class="pk-recipe-card__footer">
        <span class="pk-recipe-card__read">Read recipe →</span>
        <button class="pk-heart-btn" type="button"
          data-recipe-id="${escapeHTML(recipe.slug)}"
          data-recipe-title="${escapeHTML(recipe.title)}"
          data-recipe-category="${escapeHTML(recipe.category || '')}"
          data-recipe-url="recipe.html?slug=${slug}"
          aria-label="Save ${escapeHTML(recipe.title)}">🤍</button>
      </div>
    </a>`;
}

function initHeartButtons() {
  document.querySelectorAll('.pk-heart-btn').forEach((btn) => {
    const id = btn.dataset.recipeId;
    btn.textContent = isFavorite(id) ? '❤️' : '🤍';
    btn.setAttribute('aria-label', `${isFavorite(id) ? 'Unsave' : 'Save'} ${btn.dataset.recipeTitle}`);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const saved = toggleFavorite(id, {
        title: btn.dataset.recipeTitle,
        category: btn.dataset.recipeCategory,
        url: btn.dataset.recipeUrl,
      });
      btn.textContent = saved ? '❤️' : '🤍';
      btn.setAttribute('aria-label', `${saved ? 'Unsave' : 'Save'} ${btn.dataset.recipeTitle}`);
    });
  });
}

/* ─── Back to top (shared) ───────────────────────────────────
   One floating button, appended once per page. Hidden until the
   visitor has scrolled roughly two viewport heights, then fixed
   at the bottom-right. Smooth scrolls home unless the visitor
   prefers reduced motion. */

function initBackToTop() {
  if (!document.body || document.querySelector('.pk-back-to-top')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pk-back-to-top';
  btn.setAttribute('aria-label', 'Back to top');
  btn.textContent = '↑ Back to top';
  btn.hidden = true;
  const threshold = () => window.innerHeight * 2;
  const update = () => {
    btn.hidden = window.scrollY < threshold();
  };
  btn.addEventListener('click', () => {
    const reduce = window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  document.body.appendChild(btn);
  update();
}

/* Toggle one emoji vote. Returns true when the emoji is now voted. */
function toggleVote(recipeId, emoji) {
  const votes = getMyVotes(recipeId);
  const voted = !votes.has(emoji);
  if (voted) {
    votes.add(emoji);
  } else {
    votes.delete(emoji);
  }
  saveMyVotes(recipeId, votes);
  return voted;
}
