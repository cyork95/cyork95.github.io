/* ─── Blog likes + comments ────────────────────────────────────
 * Talks to the blog-comments Worker (see workers/blog-comments/).
 * Deployed Worker: yorkdevelops-blog-comments on the account's
 * workers.dev subdomain (deployed Dec 19, 2026).
 */
const WORKER_BASE = 'https://yorkdevelops-blog-comments.coyofroyo.workers.dev';

const LIKE_FLAG = (slug) => `blog-liked-${slug}`;

function likeLabel(count) {
  if (!Number.isFinite(count)) return '';
  return count === 1 ? '1 like' : `${count} likes`;
}

function formatCommentDate(ts) {
  const when = new Date(ts);
  if (Number.isNaN(when.getTime())) return '';
  return when.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function showStatus(note, message, isError) {
  note.textContent = message;
  note.classList.toggle('form-error', !!isError);
}

async function readJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function renderComment(item) {
  const card = document.createElement('article');
  card.className = 'comment-card';

  const head = document.createElement('p');
  head.className = 'comment-head';
  if (item.website && /^https?:\/\//.test(item.website)) {
    const link = document.createElement('a');
    link.href = item.website;
    link.rel = 'noopener noreferrer';
    link.textContent = item.name;
    head.append(link);
  } else {
    head.append(document.createTextNode(item.name));
  }
  const date = formatCommentDate(item.ts);
  if (date) {
    const when = document.createElement('time');
    when.textContent = ` — ${date}`;
    head.append(when);
  }
  card.append(head);

  // Plain text only: never innerHTML for comment data.
  const body = document.createElement('p');
  body.className = 'comment-body';
  body.textContent = item.body;
  card.append(body);

  return card;
}

async function loadLikes(slug, ui) {
  try {
    const res = await fetch(`${WORKER_BASE}/api/likes?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error(res.status);
    const data = await readJsonSafe(res);
    if (!data || !Number.isFinite(data.count)) throw new Error('bad-shape');
    ui.count.textContent = likeLabel(data.count);
    ui.count.hidden = false;
  } catch {
    // Backend unreachable: hide the count, park the button. Page still works.
    ui.count.hidden = true;
    ui.button.disabled = true;
    ui.button.title = 'Likes are unavailable right now';
  }
}

async function loadComments(slug, ui) {
  ui.list.replaceChildren();
  let items = null;
  try {
    const res = await fetch(`${WORKER_BASE}/api/comments?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error(res.status);
    const data = await readJsonSafe(res);
    if (!data || !Array.isArray(data.comments)) throw new Error('bad-shape');
    items = data.comments;
  } catch {
    const down = document.createElement('p');
    down.className = 'empty-note';
    down.textContent = 'Comments couldn\u2019t load right now — please try again later.';
    ui.list.append(down);
    ui.count.textContent = '';
    return;
  }
  ui.count.textContent = items.length === 1 ? '1' : String(items.length);
  if (!items.length) {
    const none = document.createElement('p');
    none.className = 'empty-note';
    none.textContent = 'No comments yet — yours could be the first, after review.';
    ui.list.append(none);
    return;
  }
  items.forEach((item) => ui.list.append(renderComment(item)));
}

function bindForm(slug, ui) {
  ui.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = ui.name.value.trim();
    const website = ui.website.value.trim();
    const body = ui.body.value.trim();
    const honeypot = ui.company.value;
    ui.button.disabled = true;
    try {
      const res = await fetch(`${WORKER_BASE}/api/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, name, website, body, honeypot }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) throw new Error((data && data.error) || res.status);
      showStatus(ui.note, (data && data.message) || 'Thanks — comments are reviewed before they appear.', false);
      ui.form.reset();
    } catch {
      // Keep the typed text; say plainly it did not go through.
      showStatus(ui.note, 'That didn\u2019t go through — your text is still here, please try again.', true);
    } finally {
      ui.button.disabled = false;
    }
  });
}

function bindLike(slug, ui) {
  if (localStorage.getItem(LIKE_FLAG(slug))) {
    ui.button.setAttribute('aria-pressed', 'true');
    ui.button.disabled = true;
  }
  ui.button.addEventListener('click', async () => {
    if (localStorage.getItem(LIKE_FLAG(slug))) return;
    ui.button.disabled = true;
    try {
      const res = await fetch(`${WORKER_BASE}/api/likes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data || !Number.isFinite(data.count)) throw new Error('like-failed');
      localStorage.setItem(LIKE_FLAG(slug), '1');
      ui.button.setAttribute('aria-pressed', 'true');
      ui.count.hidden = false;
      ui.count.textContent = likeLabel(data.count);
    } catch {
      ui.count.hidden = false;
      ui.count.textContent = 'Like didn\u2019t register — try again.';
      ui.button.disabled = false;
    }
  });
}

(function initEngage() {
  const section = document.getElementById('engage');
  if (!section) return;
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('slug');
  if (!slug) return;
  section.hidden = false;

  const ui = {
    button: document.getElementById('like-btn'),
    count: document.getElementById('like-count'),
    list: document.getElementById('comment-list'),
    commentCount: document.getElementById('comment-count'),
    form: document.getElementById('comment-form'),
    name: document.getElementById('comment-name'),
    website: document.getElementById('comment-website'),
    body: document.getElementById('comment-body'),
    company: document.getElementById('comment-company'),
    submit: document.getElementById('comment-submit'),
    note: document.getElementById('comment-status'),
  };
  if (!ui.button || !ui.list || !ui.form) {
    section.hidden = true;
    return;
  }

  bindLike(slug, { button: ui.button, count: ui.count });
  loadLikes(slug, { button: ui.button, count: ui.count });
  loadComments(slug, { list: ui.list, count: ui.commentCount });
  bindForm(slug, {
    form: ui.form,
    name: ui.name,
    website: ui.website,
    body: ui.body,
    company: ui.company,
    button: ui.submit,
    note: ui.note,
  });
})();
