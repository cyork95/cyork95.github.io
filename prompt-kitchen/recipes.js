/* ─── Recipe Book: browse + search ─────────────────────────────
   Mirrors the old /prompts/ index: cards render in registry order
   (featured first), live substring search across title / teaser /
   category / tags, category pills, count line, empty state.
------------------------------------------------------------------- */

let allRecipes = [];
let activeCategory = 'All';
let activeDifficulty = 'All';
let searchQuery = '';

/* recipeCard + initHeartButtons live in pk.js (shared with recipe pages). */

function filterRecipes() {
  const grid = document.getElementById('recipe-grid');
  const countEl = document.getElementById('results-count');
  const emptyState = document.getElementById('empty-state');
  if (!grid) return;

  let visible = 0;
  grid.querySelectorAll('.pk-recipe-card').forEach((card) => {
    const cardCategory = card.dataset.category ?? '';
    const searchText = [
      card.dataset.title,
      card.dataset.tags,
      card.dataset.teaser,
      cardCategory.toLowerCase(),
    ].join(' ');

    const cardDifficulty = card.dataset.difficulty ?? '';
    const matchesCategory = activeCategory === 'All' || cardCategory === activeCategory;
    const matchesDifficulty = activeDifficulty === 'All' || cardDifficulty === activeDifficulty;
    const matchesSearch = searchQuery === '' || searchText.includes(searchQuery);
    const show = matchesCategory && matchesDifficulty && matchesSearch;

    card.style.display = show ? '' : 'none';
    if (show) visible++;
  });

  if (countEl) countEl.textContent = `${visible} recipe${visible !== 1 ? 's' : ''}`;
  if (emptyState) emptyState.hidden = visible > 0;
}

function setActivePill(pills, category) {
  pills.forEach((p) => p.classList.toggle('active', p.dataset.category === category));
}

const DIFFICULTY_VALUES = ['All', 'beginner', 'home-cook', 'sous-chef'];

function setActiveDiffPill(pills, difficulty) {
  pills.forEach((p) => p.classList.toggle('active', p.dataset.difficulty === difficulty));
}

function buildDifficultyPills() {
  const container = document.getElementById('difficulty-pills');
  if (!container) return [];
  container.innerHTML = '';
  const pills = DIFFICULTY_VALUES.map((value) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pk-filter-pill${value === 'All' ? ' active' : ''}`;
    btn.dataset.difficulty = value;
    btn.textContent = value === 'All' ? 'All levels' : difficultyLabel(value);
    container.appendChild(btn);
    return btn;
  });
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeDifficulty = pill.dataset.difficulty;
      setActiveDiffPill(pills, activeDifficulty);
      filterRecipes();
    });
  });
  return pills;
}

function buildPills(categories) {
  const container = document.getElementById('filter-pills');
  if (!container) return [];
  container.innerHTML = '';
  const pills = categories.map((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pk-filter-pill${cat === 'All' ? ' active' : ''}`;
    btn.dataset.category = cat;
    btn.textContent = cat;
    container.appendChild(btn);
    return btn;
  });
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeCategory = pill.dataset.category;
      setActivePill(pills, activeCategory);
      filterRecipes();
    });
  });
  return pills;
}

fetch('data/recipes.json')
  .then((res) => {
    if (!res.ok) throw new Error(`Failed to load registry: ${res.status}`);
    return res.json();
  })
  .then((recipes) => {
    // Source sorts featured first, then by recency. The registry has no
    // dates, so featured-first is applied stably over registry order.
    allRecipes = [...recipes].sort((a, b) => Number(b.featured || false) - Number(a.featured || false));

    const grid = document.getElementById('recipe-grid');
    if (grid) grid.innerHTML = allRecipes.map(recipeCard).join('');

    const pills = buildPills(['All', ...new Set(allRecipes.map((r) => r.category))]);
    const diffPills = buildDifficultyPills();

    const searchInput = document.getElementById('recipe-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value.toLowerCase().trim();
        filterRecipes();
      });
    }

    const clearBtn = document.getElementById('btn-clear-filters');
    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', () => {
        activeCategory = 'All';
        activeDifficulty = 'All';
        searchQuery = '';
        searchInput.value = '';
        setActivePill(pills, 'All');
        setActiveDiffPill(diffPills, 'All');
        filterRecipes();
      });
    }

    initHeartButtons();
    filterRecipes();
    initBackToTop();
  })
  .catch((err) => {
    const grid = document.getElementById('recipe-grid');
    if (grid) {
      grid.innerHTML = '<p class="pk-empty-state">Could not load recipes. Make sure you are running this from a local server.</p>';
    }
    console.error(err);
  });
