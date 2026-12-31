/* The Papers: the June 2026 Conquered batch, grouped by registry section.
   Data comes from ../posts/registry.json. Batch membership is computed at
   runtime (lane + June 2026 date) — never a hard-coded slug list. */
(function () {
  'use strict';

  var SECTIONS = [
    ['programming', 'Programming'],
    ['creative-writing', 'Creative Writing'],
    ['fun', 'Fun'],
    ['tea-garden', 'Tea Garden']
  ];

  function isPapersBatch(post) {
    var lane = post.lane || 'conquered';
    return lane === 'conquered' && (post.date || '').slice(0, 7) === '2026-06';
  }

  function formatDate(iso) {
    var parts = iso.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function postUrl(slug) {
    return '../post.html?slug=' + encodeURIComponent(slug);
  }

  function renderGroups(posts) {
    var container = document.getElementById('papers-groups');
    if (!container) return;

    var batch = posts.filter(isPapersBatch);
    var bySection = {};
    batch.forEach(function (post) {
      var key = post.section || 'programming';
      if (!bySection[key]) bySection[key] = [];
      bySection[key].push(post);
    });

    var html = SECTIONS.map(function (entry) {
      var key = entry[0];
      var label = entry[1];
      var rows = (bySection[key] || []).slice().sort(function (a, b) {
        var da = a.date || '';
        var db = b.date || '';
        if (db < da) return -1;
        if (db > da) return 1;
        return 0;
      });
      var items = rows.map(function (post) {
        return '<div class="post-row" data-href="' + postUrl(post.slug) + '">' +
          '<span class="post-date">' + escapeHtml(formatDate(post.date)) + '</span>' +
          '<div class="post-meta">' +
          '<a class="post-title" href="' + postUrl(post.slug) + '">' + escapeHtml(post.title) + '</a>' +
          (post.description ? '<p class="post-description">' + escapeHtml(post.description) + '</p>' : '') +
          '</div>' +
          '</div>';
      }).join('');
      return '<section aria-label="' + escapeHtml(label) + '">' +
        '<h2 class="papers-group">' + escapeHtml(label) + ' (' + rows.length + ')</h2>' +
        items +
        '</section>';
    }).join('');

    container.innerHTML = html;

    container.addEventListener('click', function (e) {
      if (e.target.closest('.post-title')) return;
      var row = e.target.closest('.post-row');
      if (row && row.dataset.href) window.location.href = row.dataset.href;
    });
  }

  function init() {
    var container = document.getElementById('papers-groups');
    fetch('../posts/registry.json')
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load registry: ' + res.status);
        return res.json();
      })
      .then(function (posts) {
        posts.forEach(function (p) { if (!p.lane) p.lane = 'conquered'; });
        renderGroups(posts);
      })
      .catch(function (err) {
        if (container) container.innerHTML = '<p class="empty-state">Could not load papers. Make sure you are running this from a local server.</p>';
        // eslint-disable-next-line no-console
        console.error(err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
