/* Archive: calendar + by-month list. Data comes from ../posts/registry.json. */
(function () {
  'use strict';

  var LANE_LABELS = {
    conquered: 'Conquered',
    day: 'The Day',
    'loose-ends': 'Loose Ends',
    'off-script': 'Off Script',
    'night-shift': 'Night Shift',
    'just-asking': 'Just Asking'
  };

  var state = {
    posts: [],
    byDate: {},
    year: null,
    month: null, // 0-based
    selectedDay: null
  };

  function formatDate(iso) {
    var parts = iso.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function monthKey(year, month) {
    return year + '-' + String(month + 1).padStart(2, '0');
  }

  function monthLabel(year, month) {
    return new Date(year, month, 1).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long'
    });
  }

  function laneLabel(lane) {
    return LANE_LABELS[lane] || lane || 'Conquered';
  }

  /* The June 2026 Conquered batch ("The Papers"), same runtime rule as the index. */
  function isPapersBatch(post) {
    var lane = post.lane || 'conquered';
    return lane === 'conquered' && (post.date || '').slice(0, 7) === '2026-06';
  }

  function papersTag(post) {
    return isPapersBatch(post) ? ' <span class="papers-tag">Papers · Jun 2026</span>' : '';
  }

  function postUrl(slug) {
    return '../post.html?slug=' + encodeURIComponent(slug);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ─── Calendar ─── */

  function renderCalendar() {
    var title = document.getElementById('cal-title');
    var grid = document.getElementById('cal-grid');
    if (!title || !grid) return;

    title.textContent = monthLabel(state.year, state.month);

    var first = new Date(state.year, state.month, 1);
    var startWeekday = first.getDay();
    var daysInMonth = new Date(state.year, state.month + 1, 0).getDate();

    var html = '';
    var weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    weekdays.forEach(function (d) {
      html += '<span class="archive-cal__weekday">' + d + '</span>';
    });

    var i;
    for (i = 0; i < startWeekday; i++) {
      html += '<span class="archive-cal__gap"></span>';
    }

    for (i = 1; i <= daysInMonth; i++) {
      var iso = state.year + '-' + String(state.month + 1).padStart(2, '0') + '-' + String(i).padStart(2, '0');
      var entries = state.byDate[iso] || [];
      if (entries.length) {
        var selected = state.selectedDay === iso ? ' is-selected' : '';
        html += '<button type="button" class="archive-cal__day has-entries' + selected + '" data-date="' + iso + '">' +
          '<span class="archive-cal__num">' + i + '</span>' +
          '<span class="archive-cal__dot" aria-hidden="true"></span>' +
          '<span class="archive-cal__sr">, ' + entries.length + (entries.length === 1 ? ' entry' : ' entries') + '</span>' +
          '</button>';
      } else {
        html += '<span class="archive-cal__day">' + i + '</span>';
      }
    }

    grid.innerHTML = html;
    renderDayList();
  }

  function renderDayList() {
    var list = document.getElementById('cal-day-list');
    if (!list) return;

    var iso = state.selectedDay;
    if (!iso) {
      list.innerHTML = '<p class="archive-day-list__hint">Pick a marked day to see its entries.</p>';
      return;
    }

    var entries = state.byDate[iso] || [];
    if (!entries.length) {
      list.innerHTML = '';
      return;
    }

    var html = '<p class="archive-day-list__heading">' + escapeHtml(formatDate(iso)) + '</p>';
    html += entries.map(function (post) {
      return '<div class="post-row" data-href="' + postUrl(post.slug) + '">' +
        '<div class="post-meta">' +
        '<a class="post-title" href="' + postUrl(post.slug) + '">' + escapeHtml(post.title) + '</a>' +
        '<p class="post-description">' + escapeHtml(post.description || laneLabel(post.lane)) + papersTag(post) + '</p>' +
        '</div>' +
        '</div>';
    }).join('');

    list.innerHTML = html;
  }

  function shiftMonth(delta) {
    var d = new Date(state.year, state.month + delta, 1);
    state.year = d.getFullYear();
    state.month = d.getMonth();
    state.selectedDay = null;
    renderCalendar();
  }

  /* ─── By-month list ─── */

  function renderArchiveList() {
    var container = document.getElementById('archive-list');
    if (!container) return;

    if (!state.posts.length) {
      container.innerHTML = '<p class="empty-state">Nothing here yet.</p>';
      return;
    }

    var groups = {};
    var order = [];
    state.posts.forEach(function (post) {
      var key = (post.date || '').slice(0, 7);
      if (!key) return;
      if (!groups[key]) {
        groups[key] = [];
        order.push(key);
      }
      groups[key].push(post);
    });

    var html = order.map(function (key) {
      var parts = key.split('-');
      var label = monthLabel(Number(parts[0]), Number(parts[1]) - 1);
      var rows = groups[key].map(function (post) {
        return '<div class="post-row" data-href="' + postUrl(post.slug) + '">' +
          '<span class="post-date">' + escapeHtml(formatDate(post.date)) + '</span>' +
          '<div class="post-meta">' +
          '<a class="post-title" href="' + postUrl(post.slug) + '">' + escapeHtml(post.title) + '</a>' +
          '<p class="post-description">' + escapeHtml(post.description || laneLabel(post.lane)) + papersTag(post) + '</p>' +
          '</div>' +
          '</div>';
      }).join('');
      return '<h3 class="archive-month">' + escapeHtml(label) + '</h3>' + rows;
    }).join('');

    container.innerHTML = html;
  }

  /* ─── Boot ─── */

  function init() {
    var grid = document.getElementById('cal-grid');
    var prev = document.getElementById('cal-prev');
    var next = document.getElementById('cal-next');
    var dayList = document.getElementById('cal-day-list');

    if (prev) prev.addEventListener('click', function () { shiftMonth(-1); });
    if (next) next.addEventListener('click', function () { shiftMonth(1); });

    if (grid) {
      grid.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-date]');
        if (!btn) return;
        state.selectedDay = btn.getAttribute('data-date');
        renderCalendar();
      });
    }

    if (dayList) {
      dayList.addEventListener('click', function (e) {
        if (e.target.closest('.post-title')) return;
        var row = e.target.closest('.post-row');
        if (row && row.dataset.href) window.location.href = row.dataset.href;
      });
    }

    var list = document.getElementById('archive-list');
    if (list) {
      list.addEventListener('click', function (e) {
        if (e.target.closest('.post-title')) return;
        var row = e.target.closest('.post-row');
        if (row && row.dataset.href) window.location.href = row.dataset.href;
      });
    }

    fetch('../posts/registry.json')
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load registry: ' + res.status);
        return res.json();
      })
      .then(function (posts) {
        posts.forEach(function (p) { if (!p.lane) p.lane = 'conquered'; });
        posts.sort(function (a, b) {
          var da = a.date || '';
          var db = b.date || '';
          if (db < da) return -1;
          if (db > da) return 1;
          return 0;
        });
        state.posts = posts;
        state.byDate = {};
        posts.forEach(function (post) {
          if (!post.date) return;
          if (!state.byDate[post.date]) state.byDate[post.date] = [];
          state.byDate[post.date].push(post);
        });

        var now = new Date();
        state.year = now.getFullYear();
        state.month = now.getMonth();
        state.selectedDay = null;
        renderCalendar();
        renderArchiveList();
      })
      .catch(function (err) {
        if (list) list.innerHTML = '<p class="empty-state">Could not load posts. Make sure you are running this from a local server.</p>';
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
