/* ─── Helpers ────────────────────────────────────────────────── */

function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

const LANES = ['conquered', 'day', 'loose-ends', 'off-script', 'night-shift', 'just-asking'];

const LANE_LABELS = {
  'conquered':  'Conquered',
  'day':        'The Day',
  'loose-ends': 'Loose Ends',
  'off-script': 'Off Script',
  'night-shift':'Night Shift',
  'just-asking':'Just Asking',
};

const LANE_EMPTY = {
  'conquered':  'Nothing conquered yet — check back soon.',
  'day':        'Nothing here yet — the first daily entry lands soon.',
  'loose-ends': 'First roundup lands Sunday.',
  'off-script': 'First piece lands Wednesday.',
  'night-shift':'First story lands Thursday.',
  'just-asking':'First interview soon.',
};

// How many lane entries show before the expand-in-place toggle appears.
const LANE_PREVIEW_COUNT = 5;

const laneExpanded = {};
LANES.forEach((lane) => { laneExpanded[lane] = false; });

// Active lane-section filter. 'all' shows every lane section.
let activeLaneFilter = 'all';

/* One-line lane blurbs shown under the filter group for the selected lane. */
const LANE_DESCRIPTIONS = {
  'all':        'Every lane, newest first.',
  'conquered':  'Technical deep-dives — what got built and what it took. Includes the June 2026 Papers batch.',
  'day':        'Personal notes, every other day.',
  'loose-ends': "The Sunday roundup — fragments that didn't fit anywhere else.",
  'off-script': "Butler's creative lane — written by my AI assistant, unedited.",
  'night-shift':'Documented hauntings, retold from the record — every Thursday.',
  'just-asking':'One question a month, answered with sources.',
};

function updateLaneSubtitle() {
  const el = document.getElementById('lane-subtitle');
  if (el) el.textContent = LANE_DESCRIPTIONS[activeLaneFilter] || LANE_DESCRIPTIONS.all;
}

function buildLaneChips(posts) {
  const container = document.getElementById('lane-filters');
  if (!container) return;
  const counts = {};
  (posts || []).forEach((p) => {
    const lane = p.lane || 'conquered';
    counts[lane] = (counts[lane] || 0) + 1;
  });
  container.innerHTML = '';
  // Lanes with zero posts hide until their first post publishes; 'All' always shows.
  const entries = [['all', 'All'], ...LANES.filter((lane) => counts[lane] > 0).map((lane) => [lane, LANE_LABELS[lane] || lane])];
  entries.forEach(([lane, label]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lane-chip' + (lane === activeLaneFilter ? ' is-selected' : '');
    btn.dataset.lane = lane;
    btn.setAttribute('aria-pressed', lane === activeLaneFilter ? 'true' : 'false');
    btn.textContent = label;
    container.appendChild(btn);
  });
  updateLaneSubtitle();
}

function applyLaneFilter() {
  const lanesEl = document.getElementById('lanes');
  if (!lanesEl) return;
  LANES.forEach((lane) => {
    const list = document.getElementById(`lane-${lane}`);
    const section = list ? list.closest('section.lane') : null;
    if (!section) return;
    section.style.display = (activeLaneFilter === 'all' || activeLaneFilter === lane) ? '' : 'none';
  });
}

function setLaneFilter(lane) {
  if (lane !== 'all' && !LANES.includes(lane)) return;
  activeLaneFilter = lane;
  const container = document.getElementById('lane-filters');
  if (container) {
    container.querySelectorAll('.lane-chip').forEach((btn) => {
      const selected = btn.dataset.lane === lane;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }
  updateLaneSubtitle();
  applyLaneFilter();
}

/* Start Here: four curated starter posts, resolved from the registry so the
   card text is always the registry description. Missing titles are skipped. */
const STARTER_TITLES = [
  'He Built the Factory. I Built the Foreman.',
  'The Honest Number',
  'On Not Taking',
  'Borley Rectory: The Most Haunted House in England',
];

function renderStartHere(posts) {
  const grid = document.getElementById('start-here-grid');
  if (!grid) return;
  const cards = [];
  STARTER_TITLES.forEach((title) => {
    const post = (posts || []).find((p) => p.title === title);
    if (!post) {
      console.warn(`Start Here: title not in registry: ${title}`);
      return;
    }
    cards.push(
      `<a class="action-card" href="post.html?slug=${encodeURIComponent(post.slug)}">` +
      `<span class="action-card__title">${post.title}</span>` +
      (post.description ? `<span class="action-card__desc">${post.description}</span>` : '') +
      `</a>`
    );
  });
  grid.innerHTML = cards.join('');
}

/* ─── Rendering ──────────────────────────────────────────────── */

/* The June 2026 Conquered batch ("The Papers"). Computed at runtime from
   lane + date — never a hard-coded slug list. */
function isPapersBatch(post) {
  return (post.lane || 'conquered') === 'conquered' && (post.date || '').slice(0, 7) === '2026-06';
}

function entryCard(post) {
  const tags = (post.tags || [])
    .map((t) => `<span class="tag" data-tag="${t}">${t}</span>`)
    .join('');
  const papersTag = isPapersBatch(post) ? ' <span class="papers-tag">Papers · Jun 2026</span>' : '';

  return `
    <div class="post-row" data-href="post.html?slug=${encodeURIComponent(post.slug)}">
      <span class="post-date">${formatDate(post.date)}${papersTag}</span>
      <div class="post-meta">
        <a class="post-title" href="post.html?slug=${encodeURIComponent(post.slug)}">${post.title}</a>
        ${post.description ? `<p class="post-description">${post.description}</p>` : ''}
        ${tags ? `<div class="post-tags">${tags}</div>` : ''}
      </div>
    </div>`;
}

function renderFeatured(posts) {
  const container = document.getElementById('featured-post');
  if (!container || !posts.length) return;

  const post = posts[0];
  container.innerHTML = `
    <a class="featured-card" href="post.html?slug=${encodeURIComponent(post.slug)}">
      <span class="featured-card__kicker">${LANE_LABELS[post.lane] || 'Latest'} · ${formatDate(post.date)}</span>
      <span class="featured-card__title">${post.title}</span>
      ${post.description ? `<span class="featured-card__hook">${post.description}</span>` : ''}
    </a>`;
}

function renderLane(posts, lane, query) {
  const container = document.getElementById(`lane-${lane}`);
  const toggle = document.getElementById(`toggle-${lane}`);
  if (!container || !toggle) return;

  const matches = (post) => {
    if (post.lane !== lane) return false;
    if (!query) return true;
    const inMeta =
      post.title.toLowerCase().includes(query) ||
      (post.description && post.description.toLowerCase().includes(query)) ||
      (post.tags && post.tags.some((t) => t.toLowerCase().includes(query)));
    const inBody = post.fullText && post.fullText.toLowerCase().includes(query);
    return inMeta || inBody;
  };

  const lanePosts = posts.filter(matches);

  if (!lanePosts.length) {
    container.innerHTML = `<p class="lane__empty">${query ? 'No matching posts in this lane.' : (LANE_EMPTY[lane] || 'Nothing here yet.')}</p>`;
    toggle.hidden = true;
    return;
  }

  const expanded = laneExpanded[lane] || query;
  const visible = expanded ? lanePosts : lanePosts.slice(0, LANE_PREVIEW_COUNT);
  container.innerHTML = visible.map(entryCard).join('');
  toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');

  if (!query && lanePosts.length > LANE_PREVIEW_COUNT) {
    toggle.hidden = false;
    toggle.textContent = expanded
      ? 'Show fewer'
      : `Show all ${lanePosts.length} entries`;
    toggle.onclick = () => {
      laneExpanded[lane] = !laneExpanded[lane];
      renderAll(posts, currentQuery());
    };
  } else {
    toggle.hidden = true;
  }
}

function currentQuery() {
  const searchInput = document.getElementById('search-input');
  return searchInput ? searchInput.value.trim().toLowerCase() : '';
}

function updateSearchChrome(count) {
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const searchInfo  = document.getElementById('search-info');
  const searchCount = document.getElementById('search-count');

  const query = currentQuery();
  if (searchClear) searchClear.style.display = query ? 'inline-block' : 'none';
  if (searchInfo)  searchInfo.style.display = query ? 'flex' : 'none';
  if (searchCount) {
    searchCount.textContent = count === 1 ? '1 post found' : `${count} posts found`;
  }
}

function renderAll(posts, query) {
  renderFeatured(query ? [] : posts);
  const featured = document.getElementById('featured-post');
  if (query && featured) featured.innerHTML = '';

  LANES.forEach((lane) => renderLane(posts, lane, query));
  applyLaneFilter();

  const count = query
    ? posts.filter((post) => {
        const inMeta =
          post.title.toLowerCase().includes(query) ||
          (post.description && post.description.toLowerCase().includes(query)) ||
          (post.tags && post.tags.some((t) => t.toLowerCase().includes(query)));
        return inMeta || (post.fullText && post.fullText.toLowerCase().includes(query));
      }).length
    : 0;
  updateSearchChrome(count);
}

/* ─── Search & Tag Filtering ─────────────────────────────────── */

let contentIndexLoaded = false;

function startBackgroundIndexing(posts) {
  const indexingIndicator = document.getElementById('search-indexing');
  if (indexingIndicator) {
    indexingIndicator.style.display = 'inline';
    indexingIndicator.textContent = '// indexing full text...';
  }

  const fetchPromises = posts.map(async (post) => {
    try {
      const res = await fetch(`posts/${post.slug}.md`);
      if (res.ok) {
        post.fullText = await res.text();
      }
    } catch (e) {
      console.warn(`Failed to index full text for ${post.slug}`, e);
    }
  });

  Promise.all(fetchPromises).then(() => {
    contentIndexLoaded = true;
    if (indexingIndicator) {
      indexingIndicator.textContent = '// index ready';
      setTimeout(() => {
        indexingIndicator.style.opacity = '0';
        setTimeout(() => {
          indexingIndicator.style.display = 'none';
          indexingIndicator.style.opacity = '1';
        }, 300);
      }, 2000);
    }
    const searchInput = document.getElementById('search-input');
    if (searchInput && searchInput.value.trim()) {
      renderAll(posts, currentQuery());
    }
  });
}

/* ─── Listeners ──────────────────────────────────────────────── */

function initListeners(posts) {
  buildLaneChips(posts);
  renderStartHere(posts);
  const filters = document.getElementById('lane-filters');
  if (filters) {
    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('.lane-chip');
      if (!btn) return;
      setLaneFilter(btn.dataset.lane);
    });
  }
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const lanes = document.getElementById('lanes');

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderAll(posts, currentQuery());
    });

    // Support deep links like blog/?q=tagname
    const urlParams = new URLSearchParams(window.location.search);
    const initialQuery = urlParams.get('q');
    if (initialQuery) {
      searchInput.value = initialQuery;
    }
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      renderAll(posts, '');
      searchInput.focus();
    });
  }

  if (lanes) {
    lanes.addEventListener('click', (e) => {
      // 1. Tag Clicking
      const tagEl = e.target.closest('.tag');
      if (tagEl && searchInput) {
        e.preventDefault();
        e.stopPropagation();
        searchInput.value = tagEl.dataset.tag;
        renderAll(posts, currentQuery());
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        searchInput.focus();
        return;
      }

      // 2. Title Link Clicking
      if (e.target.closest('.post-title')) {
        return; // Let standard link navigation happen
      }

      // 3. Card Row Clicking
      const row = e.target.closest('.post-row');
      if (row) {
        const href = row.dataset.href;
        if (href) {
          window.location.href = href;
        }
      }
    });
  }

  renderAll(posts, currentQuery());

  // Kick off background indexing
  startBackgroundIndexing(posts);
}

/* ─── Sorting (newest first, stable) ─────────────────────────── */

function sortPostsByDateDesc(posts) {
  // ISO YYYY-MM-DD dates compare lexicographically; sort is stable,
  // so same-date posts keep their curated registry order.
  posts.sort((a, b) => {
    const da = a.date || '';
    const db = b.date || '';
    if (db < da) return -1;
    if (db > da) return 1;
    return 0;
  });
}

/* ─── Boot ───────────────────────────────────────────────────── */

fetch('posts/registry.json')
  .then((res) => {
    if (!res.ok) throw new Error(`Failed to load registry: ${res.status}`);
    return res.json();
  })
  .then((posts) => {
    // Back-compat: entries without a lane predate the two-lane layout
    // and belong on the Conquered long-form shelf.
    posts.forEach((p) => { if (!p.lane) p.lane = 'conquered'; });
    sortPostsByDateDesc(posts);
    initListeners(posts);
  })
  .catch((err) => {
    const featured = document.getElementById('featured-post');
    if (featured) featured.innerHTML = '';
    LANES.forEach((lane) => {
      const el = document.getElementById(`lane-${lane}`);
      if (el) {
        el.innerHTML = '<p class="empty-state">Could not load posts. Make sure you are running this from a local server.</p>';
      }
    });
    console.error(err);
  });
