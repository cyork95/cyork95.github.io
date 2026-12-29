/* Stumble engine. Vanilla JS, no dependencies. Fetches third-party APIs
   client-side; every failure degrades to a deck card with a human note. */
(function () {
  'use strict';

  var DATA = window.STUMBLE || {};
  var CHANNELS = DATA.CHANNELS || [];
  var THEMES = DATA.THEMES || [];
  var DECKS = DATA.DECKS || {};
  var POOL = DATA.POOL || [];
  var SEEDS = DATA.SEEDS || [];
  var GARNISH = DATA.GARNISH || [];
  var DARK_LINKS = DATA.DARK_LINKS || [];
  var WORDS = DATA.WORDS || [];
  var LIKE_KEY = 'stumble-likes-v1';
  var LAST_KEY = 'stumble-last-shown-v1';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function channelName(id) {
    for (var i = 0; i < CHANNELS.length; i++) {
      if (CHANNELS[i].id === id) return CHANNELS[i].name;
    }
    return id;
  }

  /* ---------- likes ---------- */
  function loadLikes() {
    try {
      var raw = window.localStorage.getItem(LIKE_KEY);
      if (!raw) return [];
      var list = JSON.parse(raw);
      if (!Array.isArray(list)) return [];
      return list.filter(function (c) {
        if (!c || !c.id) return false;
        if (!c.u) return true;
        return c.u.charAt(0) !== '#';
      });
    } catch (e) { return []; }
  }

  function saveLikes(list) {
    try { window.localStorage.setItem(LIKE_KEY, JSON.stringify(list)); } catch (e) { /* private mode: memory only */ }
  }

  function isLiked(id) {
    return loadLikes().some(function (c) { return c.id === id; });
  }

  function toggleLike(card) {
    var list = loadLikes();
    var at = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === card.id) { at = i; break; }
    }
    if (at >= 0) { list.splice(at, 1); }
    else { list.unshift({ id: card.id, ch: card.ch, t: card.t, b: card.b, u: card.u }); }
    saveLikes(list);
    return at < 0;
  }

  function loadLast() {
    try { return JSON.parse(window.localStorage.getItem(LAST_KEY) || '{}'); } catch (e) { return {}; }
  }

  function saveLast(map) {
    try { window.localStorage.setItem(LAST_KEY, JSON.stringify(map)); } catch (e) { /* ignore */ }
  }

  /* ---------- fetch with timeout ---------- */
  var ghCache = {};

  function ghFetch(url) {
    var now = Date.now();
    var hit = ghCache[url];
    if (hit && now - hit.t < 600000) return Promise.resolve(hit.d);
    return fetchJSON(url).then(function (d) {
      ghCache[url] = { t: now, d: d };
      return d;
    });
  }

  function fetchJSON(url, ms) {
    ms = ms || 12000;
    var ctrl = null;
    var opts = {};
    try {
      if (window.AbortController) {
        ctrl = new window.AbortController();
        opts.signal = ctrl.signal;
        setTimeout(function () { try { ctrl.abort(); } catch (e) { /* done */ } }, ms);
      }
    } catch (e) { /* older browser: plain fetch */ }
    return window.fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
  }

  /* ---------- Tier 1 runners: each resolves a card ---------- */
  var ITUNES_TERMS = ['midnight', 'paper planes', 'static noise', 'golden hour',
    'neon skyline', 'slow parade', 'velvet static', 'half light', 'paperback writer',
    'electric avenue', 'blue skies', 'night drive', 'paper moon', 'static bloom',
    'hometown glory', 'red balloon', 'ultraviolet', 'cinnamon girl', 'video killed',
    'radio ga ga', 'penny lane', 'strawberry fields', 'purple rain', 'tiny dancer',
    'rocket man', 'blue suede', 'green onions', 'blackbird singing', 'yellow submarine',
    'fire and rain', 'moon river', 'starman waiting', 'ziggy stardust', 'major tom',
    'ground control', 'space oddity', 'life on mars', 'velvet morning', 'crimson king'];
  var GH_FRESH = ['tiny roguelike terminal', 'single file game', 'generative art canvas',
    'weird esoteric interpreter', 'useless machine arduino', 'terminal dashboard'];
  var GH_DEEP = ['brainfuck quine', 'obscure cipher solver', 'single div css art',
    'ascii roguelike engine', 'esolang playground', 'tiny demoscene intro'];
  /* Weird rotation serves: memes, images, generators, deck. */
  var WEIRD_ORDER = ['memes', 'images', 'generators', 'deck'];
  var weirdIdx = Math.floor(Math.random() * WEIRD_ORDER.length);
  var genIdx = Math.floor(Math.random() * 7);

  function deckCard(ch, excludeId) {
    var deck = DECKS[ch] || [];
    if (!deck.length) throw new Error('empty deck');
    var options = deck.filter(function (c) { return c.id !== excludeId; });
    var raw = pick(options.length ? options : deck);
    return garnish({ id: raw.id, ch: ch, t: raw.t, b: raw.b, u: raw.u, g: raw.g || [] });
  }

  /* Garnish: one random quip appended when its tags overlap the card's tags. */
  function garnish(card) {
    if (!card || !GARNISH.length) return card;
    var tags = card.g || [];
    if (!tags.length) return card;
    var item = pick(GARNISH);
    var hit = (item.g || []).some(function (t) { return tags.indexOf(t) >= 0; });
    if (hit) card.b = card.b + ' ' + item.b;
    return card;
  }

  /* ---------- Dark rotation: wiki, podcasts, garnish, random story, deck ---------- */
  var DARK_WIKI_CATS = ['Category:Internet culture', 'Category:Internet memes', 'Category:Computer security',
    'Category:Cybercrime', 'Category:Paranormal', 'Category:Unexplained disappearances',
    'Category:Ghosts', 'Category:Urban legends', 'Category:Conspiracy theories', 'Category:Horror fiction'];
  var DARK_ORDER = ['wiki', 'podcasts', 'garnish', 'reddit', 'deck'];
  var darkIdx = Math.floor(Math.random() * DARK_ORDER.length);
  /* True-crime podcast terms. Verified 2026-12-21 via iTunes Search
     (media=podcast, entity=podcast, limit=200): every term returns usable
     shows — true crime 99, unsolved mysteries 79, horror stories 99,
     paranormal 99, serial killers 100, cold cases 100, ghost stories 96,
     dark history 100, conspiracy theories 100, haunted places 33. */
  var DARK_PODCAST_TERMS = ['true crime', 'unsolved mysteries', 'horror stories',
    'paranormal', 'serial killers', 'cold cases', 'ghost stories',
    'dark history', 'conspiracy theories', 'haunted places'];

  function darkWikiMember(category) {
    var url = 'https://en.wikipedia.org/w/api.php?action=query&list=categorymembers&cmtitle=' +
      encodeURIComponent(category) + '&cmtype=page&cmlimit=500&format=json&origin=*';
    return fetchJSON(url).then(function (d) {
      var ms = (d.query && d.query.categorymembers) || [];
      if (!ms.length) throw new Error('empty category');
      return pick(ms);
    });
  }

  function coldCaseCard() {
    var category = pick(['Unsolved deaths', 'Unidentified decedents']);
    return darkWikiMember('Category:' + category).then(function (member) {
      return {
        id: 't2-dark-coldcase-' + member.pageid, ch: 'dark', t: member.title,
        b: 'An article chosen at random from Wikipedia’s ' + category.toLowerCase() + ' category.',
        u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(member.title.replace(/ /g, '_')),
        verb: 'Read', src: 'Wikipedia · Tier 2'
      };
    });
  }

  function darkWiki() {
    return darkWikiMember(pick(DARK_WIKI_CATS)).then(function (member) {
      return fetchJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(member.title));
    }).then(function (s) {
      if (!s || !s.title) throw new Error('no page');
      var extract = (s.extract || '').split('. ').slice(0, 2).join('. ');
      if (extract && extract.charAt(extract.length - 1) !== '.') extract += '.';
      return {
        id: 't1-dark-wiki-' + (s.pageid || s.title), ch: 'dark', t: s.title,
        b: extract || 'A dark-corner article from the everything index.',
        u: (s.content_urls && s.content_urls.desktop && s.content_urls.desktop.page) ||
          'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(s.title).replace(/ /g, '_'))
      };
    });
  }

  /* Podcast randomizer: random verified term, up to 200 results, random index.
     iTunes Search has no offset param, so the random pick IS the offset —
     result counts run 33–100, the whole set is sampled. Up to 3 attempts,
     then the caller falls back to the deck. */
  function darkPodcast() {
    function attempt(left) {
      var term = pick(DARK_PODCAST_TERMS);
      var url = 'https://itunes.apple.com/search?term=' + encodeURIComponent(term) +
        '&media=podcast&entity=podcast&limit=200';
      return fetchJSON(url).then(function (data) {
        var hits = (data.results || []).filter(function (r) { return r.collectionId && r.collectionName; });
        if (!hits.length) throw new Error('no shows');
        var r = pick(hits);
        return {
          id: 't1-dark-pod-' + r.collectionId, ch: 'dark', t: r.collectionName,
          b: 'A dark-side podcast turn: \u2018' + term + '\u2019 on the dial. Tap through for episodes.',
          u: r.collectionViewUrl
        };
      }).catch(function (e) {
        if (left > 1) return attempt(left - 1);
        throw e;
      });
    }
    return attempt(3);
  }

  /* Garnish slot: horror-wiki random pages (link-outs, no fetch). */
  function darkGarnish() {
    var options = (DARK_LINKS || []).filter(function (c) { return c.id !== 'k-randomstory'; });
    if (!options.length) throw new Error('no garnish cards');
    var raw = pick(options);
    return Promise.resolve(garnish({ id: raw.id, ch: 'dark', t: raw.t, b: raw.b, u: raw.u, blank: true, g: raw.g || [] }));
  }

  function darkLink(id) {
    var raw = DARK_LINKS.find(function (card) { return card.id === id; });
    if (!raw) throw new Error('no dark link');
    return Object.assign({}, raw, { ch: 'dark', blank: true });
  }

  function darkDeckServe() {
    var last = loadLast();
    var deck = DECKS.dark || [];
    var options = deck.filter(function (c) { return c.id !== last.dark; });
    var raw = pick(options.length ? options : deck);
    if (!raw) throw new Error('empty deck');
    last.dark = raw.id;
    saveLast(last);
    return Promise.resolve(garnish({ id: raw.id, ch: 'dark', t: raw.t, b: raw.b, u: raw.u, g: raw.g || [] }));
  }

  function darkServe() {
    var kind = DARK_ORDER[darkIdx % DARK_ORDER.length];
    darkIdx++;
    if (kind === 'wiki') return darkWiki();
    if (kind === 'podcasts') return darkPodcast();
    if (kind === 'garnish') return Promise.resolve(darkGarnish());
    // Keep the fourth rotation slot while replacing its retired destination.
    if (kind === 'reddit') return Promise.resolve(darkLink('k-randomstory'));
    return darkDeckServe();
  }

  function darkSafeCard(tag) {
    if (tag === 'horror') return Promise.resolve(darkLink('k-randomstory'));
    var id = 'd-reportfraud';
    var pool = DECKS.dark || [];
    var found = null;
    pool.forEach(function (c) { if (c.id === id) found = c; });
    if (!found) throw new Error('no safe card');
    return Promise.resolve({ id: found.id, ch: 'dark', t: found.t, b: found.b, u: found.u, blank: true });
  }

  function darkStrike(kind) {
    var tag = kind === 'brave' ? 'horror' : 'safety';
    var options = (DECKS.dark || []).filter(function (c) { return (c.g || []).indexOf(tag) >= 0; });
    if (!options.length) return darkSafeCard(tag);
    var week = Math.floor(Date.now() / (7 * 24 * 3600 * 1000));
    var raw = options[week % options.length];
    return Promise.resolve(garnish({
      id: 't1-dark-' + kind + '-' + raw.id, ch: 'dark', t: raw.t, b: raw.b, u: raw.u, g: raw.g || []
    }));
  }

  function darkTag(tag) {
    var options = (DECKS.dark || []).filter(function (c) { return (c.g || []).indexOf(tag) >= 0; });
    if (!options.length) return darkSafeCard(tag);
    var raw = pick(options);
    return Promise.resolve(garnish({ id: raw.id, ch: 'dark', t: raw.t, b: raw.b, u: raw.u, g: raw.g || [] }));
  }

  /* Play software vaults: verified Archive.org collections + item counts.
     internetarcade 2,663 software items; consolelivingroom 24,750;
     softwarelibrary_msdos 23,221. Random offset bounded by the 10,000
     paging cap, so the draw samples the full shelf, not the first page. */
  var ARCHIVE_SOFTWARE_COLS = [
    { id: 'internetarcade', label: 'Internet Arcade', count: 2663 },
    { id: 'consolelivingroom', label: 'Console Living Room', count: 24750 },
    { id: 'softwarelibrary_msdos', label: 'MS-DOS Library', count: 23221 }
  ];
  var playIdx = Math.floor(Math.random() * 2);

  function playSoftware() {
    var col = pick(ARCHIVE_SOFTWARE_COLS);
    var page = 1 + Math.floor(Math.random() * Math.min(col.count, 10000) / 20);
    var url = 'https://archive.org/advancedsearch.php?q=' +
      encodeURIComponent('collection:(' + col.id + ') AND mediatype:software') +
      '&fl[]=identifier,title&rows=20&page=' + page + '&output=json';
    return fetchJSON(url).then(function (d) {
      var docs = ((d.response && d.response.docs) || []).filter(function (x) { return x.identifier && x.title; });
      if (!docs.length) throw new Error('no software');
      var v = pick(docs);
      return {
        id: 't1-play-soft-' + v.identifier, ch: 'play', t: v.title,
        b: 'A playable vault pull from the Archive\u2019s ' + col.label + ' shelf — boots in the frame.',
        u: 'https://archive.org/details/' + v.identifier,
        embed: 'https://archive.org/embed/' + v.identifier, embedTitle: v.title,
        src: col.label
      };
    });
  }

  /* ---------- Archive channel: five lanes in rotation + landmark link-outs ---------- */
  var ARCHIVE_LANES = [
    { id: 'texts', label: 'Texts', count: 34878827 },
    { id: 'movies', label: 'Movies', count: 11743411 },
    { id: 'audio', label: 'Audio', count: 16629592 },
    { id: 'software', label: 'Software', count: 2574895 },
    { id: 'image', label: 'Images', count: 6947580 }
  ];
  var ARCHIVE_VIDEO_COLS = [
    { id: 'prelinger', label: 'Prelinger Archives', count: 7054 },
    { id: 'classic_tv', label: 'Classic TV', count: 9839 },
    { id: 'drive_in_movie_theater_advertisements', label: 'Drive-in Theater Ads', count: 651 },
    { id: 'criterion_channel', label: 'Criterion Channel', count: 34 }
  ];
  var ARCHIVE_LANDMARKS = [
    { id: 'library_of_congress', title: 'The Library of Congress', label: 'Library of Congress', b: 'Manuscripts, maps, films, and more from the national library.' },
    { id: 'bostonpubliclibrary', title: 'Boston Public Library', label: 'Boston Public Library', b: 'Digitized collections from Boston\u2019s public library.' },
    { id: 'americana', title: 'American Libraries', label: 'Americana', b: 'Books and texts from libraries across the country.' },
    { id: 'opensource_movies', title: 'Community Video', label: 'Open Source Movies', b: 'Independent films and community uploads.' },
    { id: 'criterion_channel', title: 'Criterion Channel', label: 'Criterion Channel', b: 'A small shelf of Criterion Channel uploads.' },
    { id: 'drive_in_movie_theater_advertisements', title: 'Drive-in Theater Ads', label: 'Drive-in Theater Ads', b: 'Intermission reels and snack-bar persuasion.' },
    { id: 'classic_tv', title: 'Classic TV', label: 'Classic TV', b: 'Thousands of episodes and broadcasts.' },
    { id: 'prelinger', title: 'Prelinger Archives', label: 'Prelinger Archives', b: 'Ephemeral films: ads, school reels, home movies.' }
  ];

  function archiveLaneServe() {
    var lane = pick(ARCHIVE_LANES);
    var page = 1 + Math.floor(Math.random() * Math.min(lane.count, 10000) / 20);
    var url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent('mediatype:' + lane.id) +
      '&fl[]=identifier,title&rows=20&page=' + page + '&output=json';
    return fetchJSON(url).then(function (d) {
      var docs = ((d.response && d.response.docs) || []).filter(function (x) { return x.identifier && x.title; });
      if (!docs.length) throw new Error('no items');
      var it = pick(docs);
      return {
        id: 't1-archive-' + it.identifier, ch: 'archive', t: it.title,
        b: 'A random pull from the Internet Archive\u2019s ' + lane.label + ' lane \u2014 one shelf of millions.',
        u: 'https://archive.org/details/' + it.identifier,
        src: 'Archive \u00b7 ' + lane.label
      };
    });
  }

  function archiveLandmark() {
    var last = loadLast();
    var options = ARCHIVE_LANDMARKS.filter(function (c) { return c.id !== last.archive; });
    var raw = pick(options.length ? options : ARCHIVE_LANDMARKS);
    last.archive = raw.id;
    saveLast(last);
    return Promise.resolve({
      id: 't2-archive-' + raw.id, ch: 'archive', t: raw.title, b: raw.b,
      u: 'https://archive.org/details/' + raw.id,
      src: 'Archive \u00b7 ' + raw.label
    });
  }

  function archiveVideo() {
    var col = pick(ARCHIVE_VIDEO_COLS);
    var page = 1 + Math.floor(Math.random() * Math.min(col.count, 10000) / 20);
    var url = 'https://archive.org/advancedsearch.php?q=' +
      encodeURIComponent('collection:(' + col.id + ') AND mediatype:movies') +
      '&fl[]=identifier,title&rows=20&page=' + page + '&output=json';
    return fetchJSON(url).then(function (d) {
      var docs = ((d.response && d.response.docs) || []).filter(function (x) { return x.identifier && x.title; });
      if (!docs.length) throw new Error('no videos');
      var v = pick(docs);
      return {
        id: 't2-media-vault-' + v.identifier, ch: 'media', t: v.title,
        b: 'A playable vault film from ' + col.label + ', via the Internet Archive.',
        u: 'https://archive.org/details/' + v.identifier,
        embed: 'https://archive.org/embed/' + v.identifier, embedTitle: v.title,
        src: col.label
      };
    });
  }

  var mediaT2Idx = Math.floor(Math.random() * 2);

var T1 = {
    blogs: function () {
      var off = Math.floor(Math.random() * 24000);
      var url = 'https://longreads.com/wp-json/wp/v2/posts?per_page=1&offset=' + off + '&_fields=link,title';
      return fetchJSON(url).then(function (posts) {
        var p = posts[0];
        if (!p || !p.link) throw new Error('no essay');
        return {
          id: 't1-blog-' + p.link, ch: 'blogs', t: stripTags(p.title && p.title.rendered),
          b: 'A random essay from the longform archive. Settle in; these run long.',
          u: p.link
        };
      });
    },
    code: function () {
      var q = pick(GH_FRESH);
      var page = 1 + Math.floor(Math.random() * 3);
      var url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&per_page=10&page=' + page;
      return ghFetch(url).then(function (data) {
        var items = data.items || [];
        if (!items.length) throw new Error('no repos');
        var r = pick(items);
        return {
          id: 't1-code-' + r.id, ch: 'code',
          t: r.full_name + ' \u2605 ' + (r.stargazers_count || 0).toLocaleString('en-US'),
          b: (r.description || 'A repo the search dug up.').slice(0, 160),
          u: r.html_url
        };
      });
    },
    play: function () {
      var kind = ['seeds', 'software'][playIdx % 2];
      playIdx++;
      if (kind === 'software') return playSoftware();
      var last = loadLast();
      var games = SEEDS.filter(function (s) { return s.id !== 's-itch-rand' && s.id !== last.play; });
      var raw = pick(games.length ? games : SEEDS);
      last.play = raw.id;
      saveLast(last);
      return Promise.resolve({ id: raw.id, ch: 'play', t: raw.t, b: raw.b, u: raw.u });
    },
    learn: function () {
      return fetchJSON('https://en.wikipedia.org/api/rest_v1/page/random/summary').then(function (d) {
        if (!d.title) throw new Error('no page');
        var extract = (d.extract || '').split('. ').slice(0, 2).join('. ');
        if (extract && extract.charAt(extract.length - 1) !== '.') extract += '.';
        return {
          id: 't1-learn-' + d.pageid, ch: 'learn', t: d.title,
          b: extract || 'A random article from the everything index.',
          u: (d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page) ||
            'https://en.wikipedia.org/wiki/' + encodeURIComponent(d.title.replace(/ /g, '_')),
          img: d.thumbnail && d.thumbnail.source
        };
      });
    },
    media: function () {
      var term = pick(ITUNES_TERMS);
      var off = Math.floor(Math.random() * 100);
      var url = 'https://itunes.apple.com/search?term=' + encodeURIComponent(term) +
        '&media=music&entity=song&limit=25&offset=' + off;
      return fetchJSON(url).then(function (data) {
        var songs = (data.results || []).filter(function (s) { return s.trackId && s.trackName; });
        if (!songs.length) throw new Error('no songs');
        var s = pick(songs);
        var artist = s.artistName ? ' \u2014 ' + s.artistName : '';
        return {
          id: 't1-media-' + s.trackId, ch: 'media', t: s.trackName + artist,
          b: 'A random pull from the music catalog. Open it to hear a preview.',
          u: 'https://music.apple.com/song/id' + s.trackId,
          img: s.artworkUrl100
        };
      });
    },
    weird: function () {
      return weirdServe();
    },
    dark: function () {
      return darkServe();
    },
    archive: function () {
      return archiveLaneServe();
    },
    taste: function () {
      return mealCard('taste');
    },
    cosmos: function () {
      return cosmosDispatch();
    },
    words: function () {
      return wordsPoem();
    }
  };

  function stripTags(s) {
    return String(s || '').replace(/<[^>]*>/g, '').trim();
  }

  /* ---------- Tier 2 runners: each resolves a card ---------- */
  var LONGREADS_SPAN = 24000;

  var T2 = {
    blogs: function () {
      return fetchJSON('https://www.themarginalian.org/wp-json/wp/v2/posts?per_page=1&_fields=link,title').then(function (posts) {
        var p = posts[0];
        if (!p || !p.link) throw new Error('no post');
        return {
          id: 't2-blog-' + p.link, ch: 'blogs', t: stripTags(p.title && p.title.rendered),
          b: 'The latest entry from The Marginalian, a daily blog of art, science, and wonder.',
          u: p.link
        };
      });
    },
    code: function () {
      var q = pick(GH_DEEP);
      var page = 1 + Math.floor(Math.random() * 5);
      var url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&per_page=10&page=' + page;
      return ghFetch(url).then(function (data) {
        var items = data.items || [];
        if (!items.length) throw new Error('no repos');
        var r = pick(items);
        return {
          id: 't2-code-' + r.id, ch: 'code',
          t: r.full_name + ' \u2605 ' + (r.stargazers_count || 0).toLocaleString('en-US'),
          b: (r.description || 'A repo the search dug up.').slice(0, 160),
          u: r.html_url
        };
      });
    },
    play: function () {
      var itch = null;
      SEEDS.forEach(function (s) { if (s.id === 's-itch-rand') itch = s; });
      if (!itch) throw new Error('no randomizer');
      return Promise.resolve({ id: 't2-play-itch', ch: 'play', t: itch.t, b: itch.b, u: itch.u });
    },
    learn: function () {
      return Promise.resolve(deckCard('learn'));
    },
    media: function () {
      /* GameDistribution was dropped: no public keyless feed/API exists for
         static pages (developer platform requires signup), so the frame is gone. */
      var kind = ['petit', 'vault'][mediaT2Idx % 2];
      mediaT2Idx++;
      if (kind === 'vault') return archiveVideo();
      return Promise.resolve({
        id: 't2-media-petittube', ch: 'media', t: 'Petittube: a random corner of video',
        b: 'Zero views, maximum mystery. The next button rolls another one.',
        u: 'https://www.petittube.com/',
        embed: 'https://www.petittube.com/', embedTitle: 'Petittube random video player'
      });
    },
    archive: function () {
      return archiveLandmark();
    },
    weird: function () {
      return Promise.resolve({
        id: 't2-weird-kym', ch: 'weird', t: 'A random meme, documented',
        b: 'Opens a random entry in the meme database. New tab, bring context.',
        u: 'https://knowyourmeme.com/random', blank: true
      });
    },
    dark: function () {
      return Promise.resolve(darkLink('k-randomstory'));
    },
    taste: function () {
      return cocktailCard('taste');
    },
    cosmos: function () {
      return cosmosDeep();
    },
    words: function () {
      return wordsPlay();
    },
    surprise2: function () {
      var seconds = ['blogs', 'code', 'play', 'learn', 'media', 'weird', 'dark', 'taste', 'cosmos', 'words'];
      var ch = pick(seconds);
      if (ch === 'learn') return Promise.resolve(deckCard('learn'));
      return T2[ch]();
    }
  };

  var SURPRISE_ORDER = ['blogs', 'code', 'play', 'learn', 'media', 'weird', 'dark', 'taste', 'cosmos', 'words'];
  var surpriseIdx = Math.floor(Math.random() * SURPRISE_ORDER.length);

  /* Extra serves: latest commit (code), pool draw (media video pool). */
  function latestCommit() {
    return fetchJSON('https://api.github.com/repos/torvalds/linux/commits?per_page=1').then(function (list) {
      var c = list[0];
      if (!c) throw new Error('no commit');
      var msg = ((c.commit && c.commit.message) || 'A commit').split('\n')[0].slice(0, 90);
      return {
        id: 't1-code-' + c.sha, ch: 'code', t: msg,
        b: 'The newest commit to the Linux kernel, straight from the repo. Labelled latest, not random.',
        u: c.html_url || 'https://github.com/torvalds/linux/commits'
      };
    });
  }

  function poolDraw() {
    var last = loadLast();
    var options = POOL.filter(function (c) { return c.id !== last.pool; });
    var raw = pick(options.length ? options : POOL);
    last.pool = raw.id;
    saveLast(last);
    return Promise.resolve({ id: raw.id, ch: 'media', t: raw.t, b: raw.b, u: raw.u });
  }

  /* ---------- Live Wells bundle (Dec 2026): six keyless random serves ----------
     Each well is drawn from its own channel button (data-extra); the main
     rotation runners are untouched. Every well rejects on failure so the
     channel falls back to a deck card with the established note. */
  function scryfallCard() {
    return fetchJSON('https://api.scryfall.com/cards/random').then(function (c) {
      if (!c || !c.name) throw new Error('no card');
      var face = (c.card_faces && c.card_faces[0]) || c;
      var imgs = face.image_uris || c.image_uris || {};
      var img = imgs.normal || imgs.large;
      if (!img || !c.scryfall_uri) throw new Error('no art');
      var bits = [c.type_line, c.set_name].filter(Boolean).join(' \u00b7 ');
      var price = (c.prices && c.prices.usd) ? 'Scryfall price: $' + c.prices.usd + '. ' : '';
      return {
        id: 't1-play-scry-' + c.id, ch: 'play', t: c.name,
        b: bits + '. ' + price + 'Tier 1 \u2014 Scryfall randomizes the draw.',
        img: img, u: c.scryfall_uri, blank: true, verb: 'Visit',
        src: 'Scryfall \u00b7 Tier 1'
      };
    });
  }

  function edgepediaCard() {
    return fetchJSON('https://www.edgepedia.org/api/v1/random').then(function (d) {
      var r = d && d.result;
      if (!r || !r.title || !r.url) throw new Error('no article');
      return {
        id: 't1-learn-edge-' + r.id, ch: 'learn', t: r.title,
        b: (r.excerpt || r.snippet || 'A random entry.') + ' From Edgepedia, a young AI-built encyclopedia \u2014 a different shelf from Wikipedia. Tier 1 \u2014 Edgepedia randomizes the draw.',
        u: r.url, blank: true,
        credit: 'Via Edgepedia \u00b7 ' + ((d.license && d.license.name) || 'Edgepedia Community License'),
        src: 'Edgepedia \u00b7 Tier 1'
      };
    });
  }

  var RADIO_URL = 'https://de1.api.radio-browser.info/json/stations/search?order=random&limit=10&hidebroken=true';

  function radioServe() {
    return fetchJSON(RADIO_URL).then(function (list) {
      var ok = (list || []).filter(function (s) {
        return s && s.name && s.stationuuid && s.url_resolved &&
          s.url_resolved.indexOf('https://') === 0 && s.url_resolved.indexOf('.m3u8') === -1 &&
          s.homepage;
      });
      if (!ok.length) throw new Error('no stations');
      var s = pick(ok);
      var tags = [s.country, s.tags].filter(Boolean).join(' \u00b7 ');
      return {
        id: 't1-media-radio-' + s.stationuuid, ch: 'media', t: s.name,
        b: (tags || 'A station from somewhere.') + ' Press play on the player \u2014 the link visits the station site. Tier 1 \u2014 the directory randomizes the order.',
        u: s.homepage, blank: true, audio: s.url_resolved, verb: 'Visit',
        src: 'Radio Browser \u00b7 Tier 1'
      };
    });
  }

  function owenVideoUrl(video) {
    if (video && typeof video === 'object') return video['720p'] || video['480p'] || null;
    var out = {};
    String(video || '').replace(/['"](1080p|720p|480p|360p)['"]\s*:\s*['"]([^'"]+)['"]/g, function (m, k, v) { out[k] = v; return m; });
    return out['720p'] || out['480p'] || null;
  }

  function owenServe() {
    return fetchJSON('https://owen-wilson-wow-api.onrender.com/wows/random', 30000).then(function (d) {
      var w = d && d[0];
      if (!w || !w.movie) throw new Error('no wow');
      var src = owenVideoUrl(w.video);
      if (!src) throw new Error('no video');
      return {
        id: 't1-media-owen-' + w.movie + '-' + w.current_wow_in_movie, ch: 'media',
        t: w.movie + ' (' + w.year + ') \u2014 Wow #' + w.current_wow_in_movie + ' of ' + w.total_wows_in_movie,
        b: '\u201c' + w.full_line + '\u201d \u2014 ' + w.character + ', at ' + w.timestamp + '. Tier 1 \u2014 the source randomizes the draw.',
        video: src, poster: w.poster, u: src, blank: true,
        src: 'Owen Wilson Wow \u00b7 Tier 1'
      };
    });
  }

  var WEATHER_PLACES = [
    { n: 'Utqiagvik, Alaska', la: 71.29, lo: -156.79 }, { n: 'New Orleans', la: 29.95, lo: -90.07 },
    { n: 'Mexico City', la: 19.43, lo: -99.13 }, { n: "St. John's, Newfoundland", la: 47.56, lo: -52.71 },
    { n: 'Whitehorse, Yukon', la: 60.72, lo: -135.05 }, { n: 'Death Valley', la: 36.46, lo: -116.87 },
    { n: 'Honolulu', la: 21.31, lo: -157.86 }, { n: 'Nuuk, Greenland', la: 64.18, lo: -51.72 },
    { n: 'Havana', la: 23.14, lo: -82.37 }, { n: 'Winnipeg', la: 49.9, lo: -97.14 },
    { n: 'New York', la: 40.71, lo: -74.0 }, { n: 'Paris', la: 48.85, lo: 2.35 }, { n: 'London', la: 51.5, lo: -0.13 },
    { n: 'Quito', la: -0.18, lo: -78.47 }, { n: 'El Chalt\u00e9n, Patagonia', la: -49.33, lo: -72.88 },
    { n: 'Manaus', la: -3.12, lo: -60.02 }, { n: 'Valpara\u00edso', la: -33.04, lo: -71.63 },
    { n: 'La Paz', la: -16.5, lo: -68.15 }, { n: 'Puerto Ayora, Gal\u00e1pagos', la: -0.74, lo: -90.31 },
    { n: 'Reykjav\u00edk', la: 64.15, lo: -21.94 }, { n: 'Athens', la: 37.98, lo: 23.73 },
    { n: 'Longyearbyen, Svalbard', la: 78.22, lo: 15.63 }, { n: 'Naples', la: 40.85, lo: 14.27 },
    { n: 'T\u00f3rshavn, Faroe Islands', la: 62.01, lo: -6.77 }, { n: 'Cluj-Napoca', la: 46.77, lo: 23.62 },
    { n: 'Lisbon', la: 38.72, lo: -9.14 }, { n: 'Marrakech', la: 31.63, lo: -7.99 },
    { n: 'Nairobi', la: -1.29, lo: 36.82 }, { n: 'Timbuktu', la: 16.77, lo: -3.01 },
    { n: 'Cape Town', la: -33.92, lo: 18.42 }, { n: 'Antananarivo', la: -18.88, lo: 47.51 },
    { n: 'Cairo', la: 30.04, lo: 31.24 }, { n: 'Tokyo', la: 35.68, lo: 139.69 },
    { n: 'Ulaanbaatar', la: 47.92, lo: 106.92 }, { n: 'Varanasi', la: 25.32, lo: 82.99 },
    { n: 'Singapore', la: 1.35, lo: 103.82 }, { n: 'Vladivostok', la: 43.12, lo: 131.89 },
    { n: 'Petra', la: 30.33, lo: 35.44 }, { n: 'Kathmandu', la: 27.72, lo: 85.32 },
    { n: 'Yakutsk', la: 62.03, lo: 129.73 }, { n: 'Sydney', la: -33.87, lo: 151.21 },
    { n: 'Auckland', la: -36.85, lo: 174.76 }, { n: 'Suva, Fiji', la: -18.14, lo: 178.44 },
    { n: 'Alice Springs', la: -23.7, lo: 133.87 }, { n: 'Port Moresby', la: -9.48, lo: 147.15 },
    { n: 'Easter Island', la: -27.11, lo: -109.35 }, { n: 'McMurdo Station, Antarctica', la: -77.84, lo: 166.67 },
    { n: 'Tristan da Cunha', la: -37.06, lo: -12.31 }, { n: 'Bora Bora', la: -16.5, lo: -151.74 },
    { n: 'Thimphu, Bhutan', la: 27.47, lo: 89.64 }
  ];

  var WMO_WORDS = { 0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast',
    45: 'fog', 48: 'rime fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle',
    56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain',
    66: 'freezing rain', 67: 'freezing rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow',
    77: 'snow grains', 80: 'light showers', 81: 'showers', 82: 'violent showers',
    85: 'snow showers', 86: 'snow showers', 95: 'a thunderstorm', 96: 'a thunderstorm with hail',
    99: 'a thunderstorm with hail' };

  function weatherServe() {
    var p = pick(WEATHER_PLACES);
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + p.la + '&longitude=' + p.lo +
      '&current_weather=true&temperature_unit=fahrenheit&windspeed_unit=mph';
    return fetchJSON(url).then(function (d) {
      var w = d && d.current_weather;
      if (!w || typeof w.temperature !== 'number') throw new Error('no weather');
      var words = WMO_WORDS[w.weathercode] || 'an unusual sky';
      return {
        id: 't2-surprise-weather-' + (Date.now() % 100000), ch: 'surprise',
        t: 'Right now in ' + p.n,
        b: Math.round(w.temperature) + '\u00b0F and ' + words + ', wind ' + Math.round(w.windspeed) + ' mph. Live sky from Open-Meteo; the place was my pick (Tier 2).',
        u: 'https://open-meteo.com/', blank: true, verb: 'Visit',
        src: 'Open-Meteo \u00b7 Tier 2'
      };
    });
  }

  var floridaCache = {};

  function floridaFile(mmdd) {
    if (floridaCache[mmdd]) return Promise.resolve(floridaCache[mmdd]);
    return fetchJSON('https://juliayxhuang.github.io/florida-man-api/api/' + mmdd + '.json').then(function (list) {
      floridaCache[mmdd] = list;
      return list;
    });
  }

  function floridaIndex() {
    if (floridaCache.index) return Promise.resolve(floridaCache.index);
    return fetchJSON('https://juliayxhuang.github.io/florida-man-api/api/index.json').then(function (idx) {
      floridaCache.index = idx;
      return idx;
    });
  }

  function floridaTodayISO() {
    var d = new Date();
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }

  function floridaCard(list, mmdd) {
    var items = (list || []).filter(function (h) { return h && h.title && h.url; });
    if (!items.length) throw new Error('no headlines');
    var h = pick(items);
    return {
      id: 't3-weird-florida-' + h.date + '-' + Math.floor(Math.random() * 100000), ch: 'weird',
      t: h.title,
      b: (h.source || 'a Florida outlet') + ' \u00b7 ' + h.date + '. Drawn by date from a stocked pool of 10,000+ headlines (Tier 3).',
      u: h.url, blank: true, verb: 'Read', florida: true, floridaDate: floridaTodayISO(),
      src: 'Florida Man API \u00b7 Tier 3'
    };
  }

  function floridaServe(mmdd) {
    if (mmdd) return floridaFile(mmdd).then(function (list) { return floridaCard(list, mmdd); });
    return floridaIndex().then(function (idx) {
      var dates = ((idx && idx.dates) || []).filter(function (x) { return x && x.count > 0; });
      if (!dates.length) throw new Error('no dates');
      var x = pick(dates);
      var key = x.month + '/' + x.day;
      return floridaFile(key).then(function (list) { return floridaCard(list, key); });
    });
  }

  function wireFlorida(stage) {
    var input = stage.querySelector('.st-date');
    var go = stage.querySelector('[data-florida-go]');
    var rnd = stage.querySelector('[data-florida-random]');
    if (!input || !go || !rnd) return;
    function note(msg) {
      var s = document.querySelector('#st-status');
      if (s) s.textContent = msg;
    }
    function draw(run) {
      note('Digging up Florida\u2026');
      waitForDraw(stage, run, true).then(function (card) {
        note('');
        renderDraw(stage, card);
        wireFlorida(stage);
      }, function () {
        note('');
        try {
          renderDraw(stage, deckCard('weird'));
          note('That live pull missed \u2014 here is one from the deck instead.');
        } catch (e) {
          note('That missed \u2014 try the main button instead.');
        }
      });
    }
    go.addEventListener('click', function () {
      if (drawPending(stage)) return;
      var parts = String(input.value || '').split('-');
      if (parts.length !== 3) { note('Pick a date first.'); return; }
      draw(floridaServe(parts[1] + '/' + parts[2]));
    });
    rnd.addEventListener('click', function () {
      if (drawPending(stage)) return;
      draw(floridaServe());
    });
  }

  /* ---------- Live Wells bundle #2 (Dec 2026): seven keyless random serves ----------
     Same pattern as bundle #1: each well is drawn from its own channel button
     (data-extra); main rotation runners are untouched. Every well rejects on
     failure so the channel falls back to a deck card with the established note. */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function friendlyDate(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return iso;
    return MONTHS[parseInt(p[1], 10) - 1] + ' ' + parseInt(p[2], 10) + ', ' + p[0];
  }

  function decodeEntities(s) {
    var ta = document.createElement('textarea');
    ta.innerHTML = String(s || '');
    return ta.value;
  }

  function companyFacts() {
    return fetchJSON('https://companyfacts.dev/v1/new-businesses').then(function (d) {
      var items = (d && d.results) || [];
      if (!items.length) throw new Error('no companies');
      var r = pick(items);
      if (!r.legal_name) throw new Error('no name');
      return {
        id: 't2-surprise-company-' + (r.entity_number || Date.now() % 100000), ch: 'surprise',
        t: r.legal_name,
        b: (r.entity_type || 'A business') + ' \u00b7 ' + [r.principal_city, r.principal_state].filter(Boolean).join(', ') +
          ' \u00b7 formed ' + friendlyDate(r.formation_date) + ' \u00b7 ' + (r.status || 'status unknown') +
          '. Meanwhile, someone just started a company. Tier 2 \u2014 drawn from the week\u2019s fresh filings.',
        u: r.state_record_url || r.verify_url || 'https://companyfacts.dev/', blank: true, verb: 'Visit',
        src: 'Company Facts \u00b7 Tier 2'
      };
    });
  }

  var metDepts = null;
  var metIdsByDept = {};

  function metDeptEntry() {
    if (metDepts) return Promise.resolve(metDepts);
    return fetchJSON('https://collectionapi.metmuseum.org/public/collection/v1/departments').then(function (d) {
      var list = (d && d.departments) || [];
      if (!list.length) throw new Error('no departments');
      metDepts = list;
      return list;
    });
  }

  function metIds(deptId) {
    if (metIdsByDept[deptId]) return Promise.resolve(metIdsByDept[deptId]);
    return fetchJSON('https://collectionapi.metmuseum.org/public/collection/v1/objects?departmentIds=' + deptId).then(function (d) {
      var ids = (d && d.objectIDs) || [];
      if (!ids.length) throw new Error('no objects');
      metIdsByDept[deptId] = ids;
      return ids;
    });
  }

  function metArt(tries) {
    tries = (typeof tries === 'number') ? tries : 5;
    return metDeptEntry().then(function (list) {
      var dept = pick(list);
      return metIds(dept.departmentId).then(function (ids) {
        var id = pick(ids);
        return fetchJSON('https://collectionapi.metmuseum.org/public/collection/v1/objects/' + id).then(function (o) {
          var img = o && (o.primaryImageSmall || o.primaryImage);
          if (o && o.title && o.objectURL && img) {
            return {
              id: 't2-learn-met-' + o.objectID, ch: 'learn', t: o.title,
              b: (o.artistDisplayName || 'artist unknown') + ' \u00b7 ' + [o.objectDate, o.medium].filter(Boolean).join(' \u00b7 ') +
                '. Tier 2 \u2014 a random holding with a picture, drawn from a random department.',
              img: img, u: o.objectURL, blank: true, verb: 'Visit',
              credit: 'Via The Metropolitan Museum of Art',
              src: 'The Met \u00b7 Tier 2'
            };
          }
          if (tries <= 1) throw new Error('no image');
          return metArt(tries - 1);
        });
      });
    });
  }

  function magHint(m) {
    if (m < 3) return 'minor';
    if (m < 4) return 'light';
    if (m < 5) return 'moderate';
    if (m < 6) return 'strong';
    if (m < 7) return 'major';
    return 'great';
  }

  function usgsQuake() {
    function day(n) {
      var d = new Date(Date.now() - n * 86400000);
      function z(x) { return (x < 10 ? '0' : '') + x; }
      return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
    }
    var url = 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=' + day(7) +
      '&endtime=' + day(0) + '&minmagnitude=2.5&orderby=time&limit=20';
    return fetchJSON(url).then(function (d) {
      var feats = (d && d.features) || [];
      if (!feats.length) throw new Error('no quakes');
      var f = pick(feats);
      var p = f.properties || {};
      if (typeof p.mag !== 'number' || !p.place) throw new Error('no data');
      var depth = (f.geometry && f.geometry.coordinates && typeof f.geometry.coordinates[2] === 'number')
        ? Math.round(f.geometry.coordinates[2]) + ' km deep' : 'depth unknown';
      return {
        id: 't2-learn-usgs-' + (f.id || Date.now() % 100000), ch: 'learn',
        t: p.place,
        b: 'M' + p.mag.toFixed(1) + ', ' + magHint(p.mag) + ' \u00b7 ' +
          new Date(p.time).toLocaleString() + ' \u00b7 ' + depth + '. The ground moved here. Tier 2 \u2014 drawn from the week\u2019s recent quakes.',
        u: p.url || 'https://earthquake.usgs.gov/', blank: true, verb: 'Visit',
        src: 'USGS \u00b7 Tier 2'
      };
    });
  }

  function mealIngredients(m, n) {
    var out = [];
    for (var i = 1; i <= n; i++) {
      var ing = (m['strIngredient' + i] || '').trim();
      var mea = (m['strMeasure' + i] || '').trim();
      if (ing) out.push((mea ? mea + ' ' : '') + ing);
    }
    return out;
  }

  function mealCard(ch) {
    ch = ch || 'learn';
    return fetchJSON('https://www.themealdb.com/api/json/v1/1/random.php').then(function (d) {
      var m = d && d.meals && d.meals[0];
      if (!m || !m.strMeal) throw new Error('no meal');
      var ings = mealIngredients(m, 20);
      return {
        id: 't1-' + ch + '-meal-' + m.idMeal, ch: ch, t: m.strMeal,
        b: [m.strCategory, m.strArea].filter(Boolean).join(' \u00b7 ') +
          (ings.length ? ' \u2014 ' + ings.join(' \u00b7 ') : '') + '. Tier 1 \u2014 the source randomizes the draw.',
        img: m.strMealThumb, u: m.strSource || ('https://www.themealdb.com/meal/' + m.idMeal),
        blank: true, src: 'TheMealDB \u00b7 Tier 1'
      };
    });
  }

  function cocktailCard(ch) {
    ch = ch || 'surprise';
    return fetchJSON('https://www.thecocktaildb.com/api/json/v1/1/random.php').then(function (d) {
      var k = d && d.drinks && d.drinks[0];
      if (!k || !k.strDrink) throw new Error('no drink');
      var ings = mealIngredients(k, 15);
      return {
        id: 't1-' + ch + '-cocktail-' + k.idDrink, ch: ch, t: k.strDrink,
        b: [k.strCategory, k.strGlass, k.strAlcoholic].filter(Boolean).join(' \u00b7 ') +
          (ings.length ? ' \u2014 ' + ings.join(' \u00b7 ') : '') + '. Tier 1 \u2014 the source randomizes the draw.',
        img: k.strDrinkThumb, u: 'https://www.thecocktaildb.com/drink/' + k.idDrink,
        blank: true, verb: 'Read', src: 'TheCocktailDB \u00b7 Tier 1'
      };
    });
  }

  /* ---------- Round 2 channels: Taste, Cosmos, Words serves ----------
     Same contract as the older serves: resolve a card, reject on failure so
     the channel falls back to a deck card with the established note. */
  var COSMO_BODIES = [
    ['mercury', 'Mercury_(planet)'], ['venus', 'Venus'], ['earth', 'Earth'],
    ['mars', 'Mars'], ['jupiter', 'Jupiter'], ['saturn', 'Saturn'],
    ['uranus', 'Uranus_(planet)'], ['neptune', 'Neptune'], ['pluto', 'Pluto']
  ];

  function spaceflightArticle(a) {
    if (!a || !a.title || !a.url) throw new Error('no article');
    return {
      t: a.title,
      b: ((a.summary || 'A space dispatch.').slice(0, 160)) +
        (a.news_site ? ' \u2014 ' + a.news_site : ''),
      u: a.url, img: a.image_url || null, blank: true, verb: 'Read'
    };
  }

  function cosmosDispatch() {
    return fetchJSON('https://api.spaceflightnewsapi.net/v4/articles/?limit=1').then(function (d) {
      var base = spaceflightArticle((d && d.results && d.results[0]));
      base.id = 't1-cosmos-dispatch-latest';
      base.ch = 'cosmos';
      base.b += '. Fresh, labelled latest not random.';
      base.src = 'Spaceflight News \u00b7 fresh';
      return base;
    });
  }

  function cosmosLaunch() {
    var off = Math.floor(Math.random() * 460);
    return fetchJSON('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=20&offset=' + off).then(function (d) {
      var items = (d && d.results) || [];
      var withUrl = items.filter(function (l) {
        return l && l.name && ((l.vid_urls && l.vid_urls[0] && l.vid_urls[0].url) || (l.info_urls && l.info_urls[0] && l.info_urls[0].url));
      });
      if (!withUrl.length) throw new Error('no linkable launch');
      var l = pick(withUrl);
      var vid = (l.vid_urls && l.vid_urls[0] && l.vid_urls[0].url) || null;
      var info = (l.info_urls && l.info_urls[0] && l.info_urls[0].url) || null;
      var who = (l.launch_service_provider && l.launch_service_provider.name) || 'Unknown provider';
      var where = (l.pad && (l.pad.name || (l.pad.location && l.pad.location.name))) || 'Unknown pad';
      return {
        id: 't2-cosmos-launch-' + l.id, ch: 'cosmos', t: l.name,
        b: who + ' \u00b7 ' + where + (l.net ? ' \u00b7 NET ' + String(l.net).slice(0, 10) : '') +
          '. Tier 2 \u2014 a random offset into the launch manifest.',
        u: vid || info, blank: true, verb: vid ? 'Watch' : 'Visit',
        src: 'Launch Library 2 \u00b7 Tier 2'
      };
    });
  }

  function cosmosNews() {
    var off = Math.floor(Math.random() * 37000);
    return fetchJSON('https://api.spaceflightnewsapi.net/v4/articles/?limit=10&offset=' + off).then(function (d) {
      var items = (d && d.results) || [];
      if (!items.length) throw new Error('no articles');
      var base = spaceflightArticle(pick(items));
      base.id = 't2-cosmos-news-' + Date.now() % 1000000;
      base.ch = 'cosmos';
      base.b += '. Tier 2 \u2014 a random offset into the article index.';
      base.src = 'Spaceflight News \u00b7 Tier 2';
      return base;
    });
  }

  function cosmosBody() {
    var body = pick(COSMO_BODIES);
    return fetchJSON('https://cosmodex.nuttakul-sv.workers.dev/v1/planets/' + body[0] + '/details').then(function (d) {
      if (!d || !d.name) throw new Error('no body');
      var secs = d.sections || {};
      function num(key) {
        var s = secs[key];
        if (!s || s.value == null) return null;
        return s.name + ': ' + s.value + (s.unit && s.unit !== '1' ? ' ' + s.unit : '');
      }
      var facts = [num('summary_diameter') || num('physical_equatorial_diameter'),
        num('summary_mass') || num('physical_mass')].filter(Boolean);
      return {
        id: 't2-cosmos-body-' + d.id, ch: 'cosmos',
        t: d.name + ((d.type && d.type !== 'planet') ? ' (' + d.type + ')' : ''),
        b: (((d.parent ? 'Orbits ' + d.parent + '. ' : '')) + facts.join(' \u00b7 ')).slice(0, 220) +
          '. Tier 2 \u2014 a random planet file.',
        u: 'https://en.wikipedia.org/wiki/' + body[1],
        blank: true, verb: 'Visit', src: 'CosmoDex \u00b7 Tier 2'
      };
    });
  }

  function cosmosDeep() {
    var fns = shuffle([cosmosLaunch, cosmosNews, cosmosBody]);
    function attempt(i) {
      if (i >= fns.length) return Promise.reject(new Error('deep field missed'));
      return fns[i]().then(null, function () { return attempt(i + 1); });
    }
    return attempt(0);
  }

  function wordsPoem() {
    return fetchJSON('https://poetrydb.org/random').then(function (d) {
      var p = d && d[0];
      if (!p || !p.title || !p.author || !p.lines || !p.lines.length) throw new Error('no poem');
      var excerpt = p.lines.filter(function (l) { return l && l.trim(); }).slice(0, 2).join(' / ');
      return {
        id: 't1-words-poem-' + encodeURIComponent(p.title).slice(0, 40), ch: 'words', t: p.title,
        b: p.author + (excerpt ? ' \u2014 \u201c' + excerpt.slice(0, 140) + '\u201d' : '') +
          '. Tier 1 \u2014 the source randomizes the draw.',
        u: 'https://www.poetryfoundation.org/search?query=' + encodeURIComponent(p.title),
        blank: true, verb: 'Read', src: 'PoetryDB \u00b7 Tier 1'
      };
    });
  }

  var DATAMUSE_SEEDS = ['moon', 'sea', 'fire', 'road', 'light', 'dream', 'song', 'time', 'heart', 'night'];
  var DATAMUSE_RELS = [['rel_rhy', 'rhymes with'], ['rel_nry', 'near-rhymes with'], ['rel_trg', 'triggered by'], ['rel_jjb', 'described as']];

  function wordsPlay() {
    var seed = pick(DATAMUSE_SEEDS);
    var rel = pick(DATAMUSE_RELS);
    return fetchJSON('https://api.datamuse.com/words?' + rel[0] + '=' + encodeURIComponent(seed) + '&max_d=8&max=10').then(function (d) {
      var items = (d || []).filter(function (w) { return w && w.word; });
      if (!items.length) throw new Error('no words');
      var w = pick(items);
      return {
        id: 't2-words-play-' + encodeURIComponent(w.word).slice(0, 40), ch: 'words', t: w.word,
        b: '\u201c' + seed + '\u201d ' + rel[1] + ' \u201c' + w.word + '\u201d, says the dictionary graph.' +
          ' Tier 2 \u2014 a stocked seed word and relation, looked up live.',
        u: 'https://en.wiktionary.org/wiki/Special:Search?search=' + encodeURIComponent(w.word),
        blank: true, verb: 'Read', src: 'Datamuse \u00b7 Tier 2'
      };
    });
  }

  function wordsDefine() {
    if (!WORDS.length) return Promise.reject(new Error('no wordlist'));
    var word = pick(WORDS);
    return fetchJSON('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word)).then(function (d) {
      var e = d && d[0];
      var m = e && e.meanings && e.meanings[0];
      var def = m && m.definitions && m.definitions[0] && m.definitions[0].definition;
      if (!e || !def) throw new Error('no definition');
      var src = (e.sourceUrls && e.sourceUrls[0]) ||
        ('https://en.wiktionary.org/wiki/Special:Search?search=' + encodeURIComponent(word));
      return {
        id: 't2-words-define-' + encodeURIComponent(word), ch: 'words', t: word,
        b: ((e.phonetic ? e.phonetic + ' \u00b7 ' : '') + (m.partOfSpeech ? m.partOfSpeech + '. ' : '') + def).slice(0, 220) +
          '. Tier 2 \u2014 drawn from the stocked wordlist, defined live.',
        u: src, blank: true, verb: 'Read', src: 'Free Dictionary \u00b7 Tier 2'
      };
    });
  }

  function wordsLexicon() {
    return fetchJSON('https://randomlexicon.com/api/random-definition').then(function (d) {
      if (!d || !d.word) throw new Error('no lexicon entry');
      return {
        id: 't1-words-lexicon-' + encodeURIComponent(d.word).slice(0, 40), ch: 'words',
        t: d.word + (d.pos ? ' (' + d.pos + ')' : ''),
        b: ((d.definition || 'Fresh from the lexicon, no definition attached.')).slice(0, 220) +
          '. Tier 1 \u2014 the source randomizes the draw.',
        u: 'https://en.wiktionary.org/wiki/Special:Search?search=' + encodeURIComponent(d.word),
        blank: true, verb: 'Read', src: 'Random Lexicon \u00b7 Tier 1'
      };
    });
  }

  function titleCase(s) {
    return String(s || '').split(/[\s-]+/).map(function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function pokeCard() {
    var id = 1 + Math.floor(Math.random() * 1025);
    return fetchJSON('https://pokeapi.co/api/v2/pokemon/' + id).then(function (d) {
      if (!d || !d.name) throw new Error('no pokemon');
      var sp = d.sprites || {};
      var art = ((sp.other && sp.other['official-artwork'] && sp.other['official-artwork'].front_default) || sp.front_default);
      if (!art) throw new Error('no art');
      var types = (d.types || []).sort(function (a, b) { return a.slot - b.slot; }).map(function (t) { return t.type.name; }).join(' / ');
      var totalIn = Math.round((d.height / 10) * 39.3701);
      var ft = Math.floor(totalIn / 12);
      var inch = totalIn % 12;
      var lbs = ((d.weight / 10) * 2.20462).toFixed(1);
      var stats = (d.stats || []).slice().sort(function (a, b) { return b.base_stat - a.base_stat; });
      var top = stats.length ? titleCase(stats[0].stat.name) + ' ' + stats[0].base_stat : null;
      var abs = (d.abilities || []).slice().sort(function (a, b) { return a.slot - b.slot; });
      var abil = abs.length ? titleCase(abs[0].ability.name) : null;
      return {
        id: 't2-play-poke-' + d.id, ch: 'play', t: titleCase(d.name),
        b: [types, ft + "'" + (inch < 10 ? '0' : '') + inch + '"', lbs + ' lbs'].filter(Boolean).join(' \u00b7 ') +
          ((top || abil) ? ' \u2014 ' + [top && ('Top stat: ' + top), abil && ('Ability: ' + abil)].filter(Boolean).join(' \u00b7 ') : '') +
          '. Tier 2 \u2014 a random index into the national dex.',
        img: art, u: 'https://www.pokemon.com/us/pokedex/' + String(d.name).toLowerCase(), blank: true, verb: 'Visit',
        src: 'Pok\u00e9API \u00b7 Tier 2'
      };
    });
  }

  function triviaServe() {
    return fetchJSON('https://opentdb.com/api.php?amount=1&type=multiple').then(function (d) {
      if (!d || d.response_code !== 0 || !d.results || !d.results[0]) throw new Error('no question');
      var q = d.results[0];
      if (!q.question || !q.correct_answer || !q.incorrect_answers || q.incorrect_answers.length !== 3) throw new Error('bad shape');
      var options = shuffle([q.correct_answer].concat(q.incorrect_answers)).map(decodeEntities);
      return {
        id: 't1-play-trivia-' + Date.now() % 100000, ch: 'play', t: decodeEntities(q.question),
        b: '', trivia: { options: options, ok: options.indexOf(decodeEntities(q.correct_answer)) },
        src: decodeEntities(q.category) + ' \u00b7 ' + (q.difficulty || 'unknown') + ' \u00b7 Tier 1'
      };
    });
  }

  function wireTrivia(stage, card) {
    var note = stage.querySelector('[data-trivia-note]');
    var next = stage.querySelector('[data-trivia-next]');
    var opts = [];
    for (var i = 0; i < 4; i++) {
      var b = stage.querySelector('[data-pick="' + i + '"]');
      if (b) opts.push(b);
    }
    if (!opts.length || !next) return;
    var done = false;
    function status(msg) {
      var s = document.querySelector('#st-status');
      if (s) s.textContent = msg;
    }
    opts.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (done) return;
        done = true;
        var right = card.trivia.ok;
        opts.forEach(function (o, j) {
          o.disabled = true;
          if (j === right) o.className = 'st-btn';
        });
        if (opts.indexOf(btn) === right) {
          if (note) note.textContent = 'Correct \u2014 nice one.';
        } else {
          btn.textContent = '\u2717 ' + btn.textContent;
          if (note) note.textContent = 'Not quite \u2014 the answer was ' + card.trivia.options[right] + '.';
        }
      });
    });
    next.addEventListener('click', function () {
      if (drawPending(stage)) return;
      status('Dealing a question\u2026');
      waitForDraw(stage, triviaServe(), false).then(function (c) {
        status('');
        renderDraw(stage, c, { deal: false });
      }, function () {
        status('');
        try {
          renderDraw(stage, deckCard('play'), { deal: false });
          status('That live pull missed \u2014 here is one from the deck instead.');
        } catch (e) {
          status('That missed \u2014 try the main button instead.');
        }
      });
    });
  }

  /* ---------- Bake bundle (Dec 2026): eight stored serves (Tier 3) ----------
     Each well draws at random from its same-origin stored pool
     (/stumble/baked/<source>.json, baked by GitHub Actions). Same pattern as
     the live wells: its own channel button (data-extra); any failure falls
     back to the channel deck card with a shelf-empty note. */
  function bakedPool(file) {
    return fetchJSON('/stumble/baked/' + file).then(function (d) {
      var items = (d && d.items) || [];
      if (!items.length) throw new Error('empty pool');
      return { item: pick(items), baked: (d && d.baked_at) || '' };
    });
  }

  function poolDate(iso) {
    return iso ? friendlyDate(String(iso).slice(0, 10)) : 'unknown date';
  }

  function stockCard() {
    return bakedPool('stocks.json').then(function (pool) {
      var s = pool.item;
      if (!s.symbol || s.close == null) throw new Error('no stock');
      return {
        id: 't3-surprise-stock-' + s.symbol, ch: 'surprise', t: s.symbol,
        b: (s.name ? s.name + ' ' : '') + 'closed at $' + s.close + ' on ' + friendlyDate(s.date) +
          ' (end-of-day). Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        u: 'https://marketstack.com/', blank: true, verb: 'Visit',
        src: 'Marketstack \u00b7 Tier 3'
      };
    });
  }

  function apodCard(ch) {
    ch = ch || 'learn';
    return bakedPool('apod.json').then(function (pool) {
      var a = pool.item;
      if (!a.date || !a.image) throw new Error('no apod');
      return {
        id: 't3-' + ch + '-apod-' + a.date, ch: ch, t: a.title || 'Untitled',
        b: (a.explanation || 'A picture from space.') + ' \u2014 ' + friendlyDate(a.date) +
          '. Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        img: a.image, u: 'https://science.nasa.gov/apod/archive/',
        blank: true, verb: 'Visit', src: 'NASA APOD \u00b7 Tier 3'
      };
    });
  }

  function arxivCard() {
    return bakedPool('arxiv.json').then(function (pool) {
      var p = pool.item;
      if (!p.title || !p.url) throw new Error('no paper');
      return {
        id: 't3-learn-arxiv-' + p.id, ch: 'learn', t: p.title,
        b: (p.summary || 'Fresh from the preprint pile.') + ' \u2014 ' + [p.category, p.published].filter(Boolean).join(' \u00b7 ') +
          '. Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        u: p.url, blank: true, verb: 'Read', src: 'arXiv \u00b7 Tier 3'
      };
    });
  }

  function xkcdCard() {
    return bakedPool('xkcd.json').then(function (pool) {
      var c = pool.item;
      if (!c.img || !c.url) throw new Error('no comic');
      return {
        id: 't3-weird-xkcd-' + c.num, ch: 'weird', t: c.title || ('xkcd #' + c.num),
        b: (c.alt || 'Hover text unavailable in the archive.') +
          '. Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        img: c.img, u: c.url, blank: true, verb: 'Visit',
        credit: 'xkcd by Randall Munroe (CC BY-NC 2.5)',
        src: 'xkcd \u00b7 Tier 3'
      };
    });
  }

  function aicCard() {
    return bakedPool('aic.json').then(function (pool) {
      var a = pool.item;
      if (!a.image || !a.url) throw new Error('no artwork');
      return {
        id: 't3-learn-aic-' + a.id, ch: 'learn', t: a.title || 'Untitled',
        b: [a.artist || 'artist unknown', a.date].filter(Boolean).join(' \u00b7 ') +
          '. Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        img: a.image, hideImageOnError: true, u: a.url, blank: true, verb: 'Visit',
        credit: 'Via the Art Institute of Chicago',
        src: 'Art Institute \u00b7 Tier 3'
      };
    });
  }

  function gutenCard() {
    return bakedPool('gutendex.json').then(function (pool) {
      var g = pool.item;
      if (!g.title || !g.url) throw new Error('no book');
      return {
        id: 't3-learn-guten-' + g.id, ch: 'learn', t: g.title,
        b: ((g.authors && g.authors.length ? g.authors.join(', ') : 'author unknown')) +
          '. Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        img: g.cover, u: g.url, blank: true, verb: 'Read',
        src: 'Project Gutenberg \u00b7 Tier 3'
      };
    });
  }

  /* PunkAPI well REMOVED Dec 23, 2026 (verify-or-drop): api.punkapi.com/v2 is
     decommissioned with no working keyless endpoint. See catalogues.mjs note. */

  function fruitCard() {
    return bakedPool('fruityvice.json').then(function (pool) {
      var f = pool.item;
      if (!f.name || !f.nutrition) throw new Error('no fruit');
      var n = f.nutrition;
      function g(v, unit) { return (v == null ? '?' : v) + unit; }
      return {
        id: 't3-learn-fruit-' + f.name.toLowerCase(), ch: 'learn', t: f.name,
        b: [(f.family || 'a fruit'),
          g(n.calories, ' cal') + ', ' + g(n.sugar, 'g sugar') + ', ' + g(n.protein, 'g protein') +
          ', ' + g(n.carbohydrates, 'g carbs') + ', ' + g(n.fat, 'g fat') + ' per 100g'].join(' \u00b7 ') +
          '. Tier 3 \u2014 stored pool, baked ' + poolDate(pool.baked) + '.',
        u: 'https://www.fruityvice.com/', blank: true, verb: 'Visit',
        src: 'Fruityvice \u00b7 Tier 3'
      };
    });
  }

  /* Weird rotation: memes, images, generators, deck. */
  function imgflipMeme() {
    return fetchJSON('https://api.imgflip.com/get_memes').then(function (data) {
      var memes = (data.data && data.data.memes) || [];
      if (!memes.length) throw new Error('no memes');
      var m = pick(memes);
      return {
        id: 't1-weird-' + m.id, ch: 'weird', t: m.name + ' (meme template)',
        b: 'A random template from the meme API. Caption it in your head.',
        u: m.page_url || m.url, img: m.url
      };
    });
  }

  function cleanFileName(title) {
    var t = String(title || '').replace(/^File:/, '').replace(/\.[A-Za-z0-9]+$/, '');
    t = t.replace(/_/g, ' ').replace(/[-–—]/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length > 70) t = t.slice(0, 67) + '...';
    return t || 'Untitled file';
  }

  function commonsImage() {
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&generator=random&grnnamespace=6&grnlimit=1' +
      '&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=640&format=json&origin=*';
    return fetchJSON(url).then(function (data) {
      var pages = (data.query && data.query.pages) || {};
      var pg = pages[Object.keys(pages)[0]];
      if (!pg || !pg.imageinfo || !pg.imageinfo[0]) throw new Error('no image');
      var ii = pg.imageinfo[0];
      var meta = ii.extmetadata || {};
      var artist = stripTags((meta.Artist && meta.Artist.value) || 'Unknown photographer');
      return {
        id: 't1-weird-commons-' + (pg.pageid || Date.now()), ch: 'weird',
        t: 'Random image: ' + cleanFileName(pg.title),
        b: 'A freely licensed image from Wikimedia Commons, served at random.',
        img: ii.thumburl || ii.url, u: ii.descriptionurl,
        credit: 'Photo: ' + artist + ' · via Wikimedia Commons',
        shareable: true
      };
    });
  }

  function stackExchangeCard() {
    return fetchJSON('https://api.stackexchange.com/2.3/sites?pagesize=200').then(function (data) {
      var sites = (data.items || []).filter(function (site) {
        return site.site_type === 'main_site' && site.name && site.site_url;
      });
      if (!sites.length) throw new Error('no Q&A sites');
      var site = pick(sites);
      return {
        id: 't2-weird-stackex-' + site.api_site_parameter, ch: 'weird', t: site.name,
        b: site.audience || 'A whole Q&A community, chosen at random.',
        u: site.site_url, blank: true, verb: 'Visit', src: 'Stack Exchange · Tier 2'
      };
    });
  }

  var GEN = {
    names: {
      first: ['Ash', 'Bram', 'Cora', 'Dain', 'Elswyth', 'Fen', 'Greta', 'Hollis', 'Ivo', 'Juniper', 'Kell', 'Liora', 'Merrick', 'Nia', 'Orin', 'Petra', 'Quill', 'Rosalind', 'Soren', 'Tilda'],
      last: ['Ashdown', 'Blackbriar', 'Coppersmith', 'Dunmore', 'Elmsworth', 'Fairwind', 'Grimshaw', 'Honeycutt', 'Ironbrow', 'Lantern', 'Mossgrove', 'Nightingale', 'Oakhart', 'Puddleduck', 'Quarryman', 'Ravensworth', 'Stonebridge', 'Thistledown', 'Underbough', 'Weatherby']
    },
    tavernAdj: ['Rusty', 'Golden', 'Sleepy', 'Prancing', 'Salty', 'One-Eyed', 'Merry', 'Silent', 'Copper', 'Velvet', 'Crooked', 'Lazy'],
    tavernNoun: ['Badger', 'Lantern', 'Tankard', 'Pony', 'Anchor', 'Parrot', 'Crown', 'Oak', 'Kettle', 'Fox', 'Bell', 'Dragon'],
    madWho: ['the mayor', 'a retired dragon', 'the lighthouse keeper', 'a nervous bard', 'the tax collector', 'a sleepwalking knight'],
    madDid: ['lost', 'enchanted', 'misplaced', 'married', 'painted gold'],
    madThing: ['the town bell', 'everyone\u2019s left shoe', 'the harvest moon', 'the mayor\u2019s wig', 'Tuesday'],
    excuses: ['the bus waved back but did not stop', 'my sourdough starter filed a complaint', 'a goose claimed my parking spot', 'the elevator is unionizing', 'my alarm joined a band', 'GPS sent me to 2019'],
    bandAdj: ['Velvet', 'Static', 'Midnight', 'Paper', 'Copper', 'Sleepy', 'Electric', 'lonely', 'Crimson', 'Modest'],
    bandNoun: ['Parachutes', 'Badgers', 'Antennas', 'Teacups', 'Fireflies', 'Postcards', 'Lanterns', 'Submarines'],
    questWho: ['A mushroom farmer', 'The night-shift baker', 'A retired pirate', 'The village librarian', 'A time-travelling janitor'],
    questTask: ['rescue', 'relocate', 'befriend', 'out-sing', 'hide'],
    questThing: ['haunted teapot', 'runaway parade float', 'cursed trombone', 'sleepy griffin', 'enormous turnip'],
    questWhen: ['the next full moon', 'closing time', 'the tide comes in', 'the inspector arrives'],
    powers: ['turn stale bread fresh again', 'always find the good parking spot', 'hear what plants gossip about', 'pause pigeons mid-strut'],
    catches: ['only on Tuesdays', 'but it narrates everything you do', 'but pigeons remember', 'and it smells faintly of soup']
  };

  function genCard() {
    var kinds = ['name', 'tavern', 'madlib', 'excuse', 'band', 'quest', 'power'];
    var kind = kinds[genIdx % kinds.length];
    genIdx++;
    var t, b;
    if (kind === 'name') {
      t = 'Fantasy name: ' + pick(GEN.names.first) + ' ' + pick(GEN.names.last);
      b = 'A name for your next character, tavern NPC, or Wi-Fi network.';
    } else if (kind === 'tavern') {
      t = 'Tavern: The ' + pick(GEN.tavernAdj) + ' ' + pick(GEN.tavernNoun);
      b = 'Every adventure starts somewhere warm with questionable stew.';
    } else if (kind === 'madlib') {
      t = 'Mini story: ' + pick(GEN.madWho) + ' ' + pick(GEN.madDid) + ' ' + pick(GEN.madThing);
      b = 'A three-word epic. Tell it with total confidence.';
    } else if (kind === 'excuse') {
      t = 'Excuse: ' + pick(GEN.excuses);
      b = 'Sorry you are late. This ought to cover it.';
    } else if (kind === 'band') {
      t = 'Band name: The ' + pick(GEN.bandAdj) + ' ' + pick(GEN.bandNoun);
      b = 'Unclaimed as far as anyone here knows. First album writes itself.';
    } else if (kind === 'quest') {
      t = 'Quest: ' + pick(GEN.questWho) + ' needs you to ' + pick(GEN.questTask) + ' the ' + pick(GEN.questThing);
      b = 'Deadline: ' + pick(GEN.questWhen) + '. Reward: glory (store credit).';
    } else {
      t = 'Superpower: ' + pick(GEN.powers);
      b = 'The catch: it works ' + pick(GEN.catches) + '.';
    }
    return {
      id: 't1-weird-gen-' + kind + '-' + Date.now() % 100000, ch: 'weird', t: t,
      b: b + ' Made up on the spot \u2014 nothing to visit, but you can save it.'
    };
  }

  function weirdServe() {
    var kind = WEIRD_ORDER[weirdIdx % WEIRD_ORDER.length];
    weirdIdx++;
    if (kind === 'memes') return imgflipMeme();
    if (kind === 'images') return commonsImage();
    if (kind === 'generators') return Promise.resolve(genCard());
    return Promise.resolve(deckCard('weird'));
  }

  function surpriseT1() {
    var ch = SURPRISE_ORDER[surpriseIdx % SURPRISE_ORDER.length];
    surpriseIdx++;
    return T1[ch]();
  }

  /* Keep the previous card in the layout while the shuffle and the fetch run together. */
  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function drawPending(stage) {
    return stage.getAttribute('aria-busy') === 'true';
  }

  function waitForDraw(stage, run, animate) {
    stage.setAttribute('aria-busy', 'true');
    var shuffleNote;
    var beat = Promise.resolve();
    if (animate && !reducedMotion()) {
      shuffleNote = document.createElement('span');
      shuffleNote.className = 'st-shuffle-note';
      shuffleNote.setAttribute('aria-hidden', 'true');
      shuffleNote.textContent = 'Digging\u2026';
      stage.appendChild(shuffleNote);
      stage.classList.add('st-shuffling');
      beat = new Promise(function (resolve) { setTimeout(resolve, 450); });
    }

    function finish() {
      if (shuffleNote) shuffleNote.remove();
      stage.classList.remove('st-shuffling');
      stage.removeAttribute('aria-busy');
    }

    return run.then(function (card) {
      return beat.then(function () { finish(); return card; });
    }, function (error) {
      return beat.then(function () { finish(); throw error; });
    });
  }

  /* ---------- card rendering ---------- */
  /* One verb-led action per card. Save/share stay plain text (see .st-like-btn):
     the action link is the card's single button-styled element. */
  function actionVerb(card) {
    if (card.verb) return card.verb;
    if (card.ch === 'blogs' || card.ch === 'learn') return 'Read';
    if (card.ch === 'play') return 'Play';
    if (card.ch === 'media') {
      if (card.embed) return 'Watch';
      if ((card.g || []).indexOf('music') >= 0) return 'Listen';
      if (/music\.apple\.com/.test(card.u || '')) return 'Listen';
      return 'Watch';
    }
    return 'Visit';
  }

  function renderCard(stage, card, opts) {
    opts = opts || {};
    var liked = isLiked(card.id);
    var media = '';
    if (card.img) {
      media = '<img src="' + esc(card.img) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' +
        (card.hideImageOnError ? ' onerror="this.hidden=true"' : ' onerror="this.remove()"') + ' />';
    } else if (card.embed && opts.embed !== false) {
      media = '<iframe src="' + esc(card.embed) + '" title="' + esc(card.embedTitle || card.t) +
        '" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>';
    } else if (card.video) {
      media = '<video controls preload="metadata" style="max-width:100%"' +
        (card.poster ? ' poster="' + esc(card.poster) + '"' : '') + ' src="' + esc(card.video) + '"></video>';
    } else if (card.audio) {
      media = '<audio controls preload="none" style="max-width:100%" src="' + esc(card.audio) + '"></audio>';
    }
    var openAttrs = card.u
      ? 'href="' + esc(card.u) + '"' + (card.blank ? ' target="_blank" rel="noopener"' : '')
      : 'href="#stumble-' + esc(card.id) + '"';
    var openLink = card.u
      ? '<a class="st-card__open" ' + openAttrs + '>' + actionVerb(card) + ' &#8594;</a>'
      : '<span class="st-card__open" aria-hidden="true">Made up on the spot &mdash; nothing to visit</span>';
    var credit = card.credit
      ? '<p class="st-card__credit">' + esc(card.credit) + '</p>'
      : '';
    var floridaCtl = card.florida
      ? '<input type="date" class="st-date" value="' + esc(card.floridaDate || '') + '" aria-label="Pick a month and day" />' +
        '<button type="button" class="st-like-btn" data-florida-go>Look up</button>' +
        '<button type="button" class="st-like-btn" data-florida-random>Random date</button>'
      : '';
    if (card.trivia) {
      stage.innerHTML =
        '<article class="st-card st-card--pop" data-card-id="' + esc(card.id) + '">' +
        '<p class="st-card__eyebrow">' + esc(card.src || channelName(card.ch)) + '</p>' +
        '<h3>' + esc(card.t) + '</h3>' +
        '<div>' + card.trivia.options.map(function (a, i) {
          return '<button type="button" class="st-btn st-btn--ghost" data-pick="' + i + '">' + esc(a) + '</button>';
        }).join(' ') + '</div>' +
        '<p data-trivia-note role="status"></p>' +
        '<div class="st-card__row">' +
        '<button type="button" class="st-like-btn" data-trivia-next>Next question \u21BB</button>' +
        '<button type="button" class="st-like-btn" data-like="' + esc(card.id) + '" aria-pressed="' +
        (liked ? 'true' : 'false') + '">' + (liked ? 'Saved \u2665' : 'Save it \u2661') + '</button>' +
        '</div></article>';
      wireTrivia(stage, card);
    } else {
      stage.innerHTML =
        '<article class="st-card' + (opts.deal ? ' st-card--deal' : '') + '" data-card-id="' + esc(card.id) + '">' +
        '<p class="st-card__eyebrow">' + esc(card.src || channelName(card.ch)) + '</p>' +
        '<h3>' + (card.u
          ? '<a ' + openAttrs + '>' + esc(card.t) + '</a>'
          : esc(card.t)) + '</h3>' +
        '<p>' + esc(card.b) + '</p>' + media + credit +
        '<div class="st-card__row">' + openLink +
        '<button type="button" class="st-like-btn" data-like="' + esc(card.id) + '" aria-pressed="' +
        (liked ? 'true' : 'false') + '">' + (liked ? 'Saved \u2665' : 'Save it \u2661') + '</button>' +
        (card.shareable ? '<button type="button" class="st-like-btn" data-share>Share \u21AA</button>' : '') +
        floridaCtl +
        '</div></article>';
    }
    var likeBtn = stage.querySelector('[data-like]');
    if (likeBtn) {
      likeBtn.addEventListener('click', function () {
        var now = toggleLike(card);
        likeBtn.setAttribute('aria-pressed', now ? 'true' : 'false');
        likeBtn.textContent = now ? 'Saved \u2665' : 'Save it \u2661';
      });
    }
    var shareBtn = stage.querySelector('[data-share]');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var text = card.t + (card.u ? ' \u2014 ' + card.u : '');
        function done(label) {
          shareBtn.textContent = label;
          setTimeout(function () { shareBtn.textContent = 'Share \u21AA'; }, 2000);
        }
        if (navigator.share) {
          navigator.share({ title: card.t, text: card.b, url: card.u }).then(function () { done('Shared!'); }, function () { done('Share \u21AA'); });
        } else if (navigator.clipboard && navigator.clipboard.writeText && card.u) {
          navigator.clipboard.writeText(text).then(function () { done('Copied!'); }, function () { done('Share \u21AA'); });
        }
      });
    }
    if (card.embed) {
      var row = stage.querySelector('.st-card__row');
      var next = document.createElement('button');
      next.type = 'button';
      next.className = 'st-like-btn';
      next.textContent = 'Next video \u21BB';
      next.addEventListener('click', function () {
        var frame = stage.querySelector('iframe');
        if (frame) frame.src = frame.src;
      });
      if (row) row.appendChild(next);
    }
  }

  function renderDraw(stage, card, opts) {
    opts = opts || {};
    if (opts.deal !== false) opts.deal = !reducedMotion();
    renderCard(stage, card, opts);

    var heading = stage.querySelector('h3');
    if (!heading || stage.id !== 'st-stage') return;
    var bounds = heading.getBoundingClientRect();
    var topInset = parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 0;
    if (bounds.top >= topInset && bounds.bottom <= window.innerHeight) return;

    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      block: 'start',
      behavior: reducedMotion() ? 'instant' : 'smooth'
    });
  }

  function renderDeckList(root, cards, showChannel) {
    root.innerHTML = cards.map(function (raw) {
      var ch = raw.ch;
      var chLine = showChannel ? '<p class="st-mini__ch">' + esc(channelName(ch)) + '</p>' : '';
      return '<li class="st-mini">' + chLine + '<h3><a href="' + esc(raw.u) + '">' +
        esc(raw.t) + '</a></h3><p>' + esc(raw.b) + '</p>' +
        '<button type="button" class="st-like-btn" data-deck-like="' + esc(raw.id) + '|' + esc(ch) +
        '" aria-pressed="' + (isLiked(raw.id) ? 'true' : 'false') + '">' +
        (isLiked(raw.id) ? 'Saved \u2665' : 'Save \u2661') + '</button></li>';
    }).join('');
    $all('[data-deck-like]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-deck-like').split('|');
        var ch = parts[1];
        var found = null;
        (DECKS[ch] || []).forEach(function (c) { if (c.id === parts[0]) found = c; });
        if (!found) return;
        var now = toggleLike({ id: found.id, ch: ch, t: found.t, b: found.b, u: found.u });
        btn.setAttribute('aria-pressed', now ? 'true' : 'false');
        btn.textContent = now ? 'Saved \u2665' : 'Save \u2661';
      });
    });
  }

  /* ---------- channel pages ---------- */
  function deckWithChannel(ch) {
    return (DECKS[ch] || []).map(function (c) {
      return { id: c.id, ch: ch, t: c.t, b: c.b, u: c.u };
    });
  }

  function initChannel(page) {
    var ch = page === 'surprise' ? 'surprise' : page;
    var stage = $('#st-stage');
    var status = $('#st-status');
    var btn = $('#st-go');
    var deckRoot = $('#st-deck-list');
    var tierBtns = $all('[data-tier]');
    var tier = 't1';

    function setStatus(msg) { if (status) status.textContent = msg; }

    function runner() {
      if (ch === 'surprise') return tier === 't1' ? surpriseT1 : T2.surprise2;
      return tier === 't1' ? T1[ch] : T2[ch];
    }

    function fallbackNote() {
      return tier === 't1'
        ? 'That live pull missed \u2014 here is one from the deck instead.'
        : 'That deep cut missed \u2014 here is one from the deck instead.';
    }

    function deckFallbackId() {
      return ch === 'surprise' ? pick(SURPRISE_ORDER) : ch;
    }

    function stumble() {
      if (!stage || drawPending(stage)) return;
      setStatus(tier === 't1' ? 'Rolling the dice\u2026' : 'Digging deeper\u2026');
      var run;
      try { run = runner()(); }
      catch (e) { run = Promise.reject(e); }
      waitForDraw(stage, run, true).then(function (card) {
        setStatus('');
        renderDraw(stage, card);
      }).catch(function () {
        try {
          var fb = ch === 'surprise' ? deckCard(deckFallbackId()) : deckCard(ch);
          if (!fb.u) fb = deckCard('learn');
          setStatus(fallbackNote());
          renderDraw(stage, fb, { embed: false });
        } catch (e) {
          setStatus('The deck is empty somewhere. Try again?');
          stage.innerHTML = '';
        }
      });
    }

    if (btn) btn.addEventListener('click', stumble);

    $all('[data-extra]').forEach(function (x) {
      x.addEventListener('click', function () {
        var kind = x.getAttribute('data-extra');
        if (!stage || drawPending(stage)) return;
        if (kind === 'pool' || kind === 'latest') {
          setStatus(kind === 'pool' ? 'Drawing from the pool\u2026' : 'Fetching the latest\u2026');
          var run0 = kind === 'pool' ? poolDraw() : latestCommit();
          waitForDraw(stage, run0, true).then(function (card) {
            setStatus('');
            renderDraw(stage, card);
          }).catch(function () {
            setStatus('That missed \u2014 try the main button instead.');
            stage.innerHTML = '';
          });
          return;
        }
        setStatus('Drawing something new\u2026');
        var run;
        try {
          if (kind === 'scryfall') run = scryfallCard();
          else if (kind === 'edgepedia') run = edgepediaCard();
          else if (kind === 'radio') run = radioServe();
          else if (kind === 'wow') run = owenServe();
          else if (kind === 'weather') run = weatherServe();
          else if (kind === 'company') run = companyFacts();
          else if (kind === 'met') run = metArt();
          else if (kind === 'usgs') run = usgsQuake();
          else if (kind === 'mealdb') run = mealCard();
          else if (kind === 'cocktail') run = cocktailCard();
          else if (kind === 'poke') run = pokeCard();
          else if (kind === 'trivia') run = triviaServe();
          else if (kind === 'stocks') run = stockCard();
          else if (kind === 'apod') run = apodCard();
          else if (kind === 'arxiv') run = arxivCard();
          else if (kind === 'xkcd') run = xkcdCard();
          else if (kind === 'aic') run = aicCard();
          else if (kind === 'guten') run = gutenCard();
          else if (kind === 'fruit') run = fruitCard();
          else if (kind === 'stackex') run = stackExchangeCard();
          else if (kind === 'define') run = wordsDefine();
          else if (kind === 'lexicon') run = wordsLexicon();
          else run = floridaServe();
        } catch (e) { run = Promise.reject(e); }
        var bakedKinds = ['stocks', 'apod', 'arxiv', 'xkcd', 'aic', 'guten', 'fruit'];
        waitForDraw(stage, run, kind !== 'trivia').then(function (card) {
          setStatus('');
          renderDraw(stage, card, { deal: kind !== 'trivia' });
          if (card.florida) wireFlorida(stage);
        }).catch(function () {
          try {
            var fb = ch === 'surprise' ? deckCard(deckFallbackId()) : deckCard(ch);
            setStatus(bakedKinds.indexOf(kind) !== -1
              ? 'That shelf is empty \u2014 here is one from the deck instead.'
              : 'That live pull missed \u2014 here is one from the deck instead.');
            renderDraw(stage, fb, { embed: false, deal: kind !== 'trivia' });
          } catch (e) {
            setStatus('That missed \u2014 try the main button instead.');
            stage.innerHTML = '';
          }
        });
      });
    });

    // The stocks well has no pool until Cody adds MARKETSTACK_KEY, so its
    // button hides itself when stocks.json is absent (fallback still covers races).
    $all('[data-extra]').forEach(function (x) {
      if (x.getAttribute('data-extra') !== 'stocks') return;
      var btn = x;
      fetch('/stumble/baked/stocks.json', { method: 'HEAD' }).then(function (res) {
        if (!res.ok && btn.parentNode) btn.parentNode.removeChild(btn);
      }, function () {
        if (btn.parentNode) btn.parentNode.removeChild(btn);
      });
    });

    tierBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        tier = b.getAttribute('data-tier');
        tierBtns.forEach(function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
      });
    });

    if (ch === 'dark') {
      $all('[data-dark]').forEach(function (x) {
        x.addEventListener('click', function () {
          var kind = x.getAttribute('data-dark');
          if (!stage || drawPending(stage)) return;
          setStatus('Consulting the dark\u2026');
          var run;
          try {
            if (kind === 'wiki') run = darkWiki();
            else if (kind === 'podcasts') run = darkPodcast();
            else if (kind === 'garnish') run = Promise.resolve(darkGarnish());
            else if (kind === 'coldcases') run = coldCaseCard();
            else if (kind === 'creepypasta' || kind === 'randomstory') run = Promise.resolve(darkLink('k-' + kind));
            else if (kind === 'brave' || kind === 'light') run = darkStrike(kind);
            else run = darkTag(kind);
          } catch (e) { run = Promise.reject(e); }
          waitForDraw(stage, run, true).then(function (card) {
            setStatus('');
            renderDraw(stage, card);
          }).catch(function () {
            var fbRun;
            try {
              fbRun = kind === 'coldcases' ? Promise.resolve(deckCard('dark')) :
                darkSafeCard(kind === 'brave' || kind === 'horror' ? 'horror' : 'safety');
            }
            catch (e2) {
              setStatus('The dark is quiet. Try again?');
              stage.innerHTML = '';
              return;
            }
            fbRun.then(function (fb) {
              setStatus(kind === 'coldcases' ? 'That live pull missed — here is one from the deck instead.' : fallbackNote());
              renderDraw(stage, fb, { embed: false });
            }, function () {
              setStatus('The dark is quiet. Try again?');
              stage.innerHTML = '';
            });
          });
        });
      });
    }

    if (stage) {
      var initialChannel = ch === 'surprise' ? pick(Object.keys(DECKS)) : ch;
      renderCard(stage, deckCard(initialChannel));
    }

    if (deckRoot) {
      var pool = [];
      if (ch === 'surprise') {
        Object.keys(DECKS).forEach(function (k) { pool = pool.concat(deckWithChannel(k)); });
      } else {
        pool = deckWithChannel(ch);
      }
      var preview = shuffle(pool).slice(0, 5);
      renderDeckList(deckRoot, preview, ch === 'surprise');
      var openBtn = $('#st-open-deck');
      if (openBtn) {
        var target = ch === 'surprise' ? '/stumble/browse/' : '/stumble/browse/?channel=' + encodeURIComponent(ch);
        openBtn.setAttribute('href', target);
      }
    }
  }

  /* ---------- themed stumbles: tag-driven views over the existing decks ----------
     A card belongs to a theme when ANY of its `g` tags is in the theme's tag
     set. Unlike the channel pages (which deal random with replacement), a
     theme page drains a shuffled copy of its union with no repeats, then
     reshuffles when the shelf runs out. Same card ids and channels as the
     decks, so saves land in the same localStorage list the Likes page reads. */
  var themeQueues = {};

  function themeById(slug) {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === slug) return THEMES[i];
    }
    return null;
  }

  function themeUnion(theme) {
    var out = [];
    Object.keys(DECKS).forEach(function (ch) {
      (DECKS[ch] || []).forEach(function (c) {
        var tags = c.g || [];
        var hit = tags.some(function (t) { return theme.tags.indexOf(t) >= 0; });
        if (hit) out.push({ id: c.id, ch: ch, t: c.t, b: c.b, u: c.u, g: tags });
      });
    });
    return out;
  }

  function themeDraw(theme) {
    var q = themeQueues[theme.id];
    if (!q || !q.length) q = themeQueues[theme.id] = shuffle(themeUnion(theme));
    if (!q.length) throw new Error('empty theme');
    return garnish(q.pop());
  }

  function renderThemeCard(stage, card) {
    renderCard(stage, card);
    var article = stage.querySelector('article');
    var row = article && article.querySelector('.st-card__row');
    if (!article || !row) return;
    var extra = document.createElement('div');
    var tags = card.g || [];
    var html = '';
    if (tags.length) {
      html += '<p class="st-card__tags">' + tags.map(function (t) {
        return '<span>#' + esc(t) + '</span>';
      }).join(' ') + '</p>';
    }
    html += '<p class="st-card__credit">From <a href="/stumble/' + esc(card.ch) +
      '/">' + esc(channelName(card.ch)) + '</a> deck.</p>';
    extra.innerHTML = html;
    article.insertBefore(extra, row);
  }

  function initTheme(slug) {
    var theme = themeById(slug);
    var stage = $('#st-stage');
    var status = $('#st-status');
    var btn = $('#st-go');
    var deckRoot = $('#st-deck-list');
    function setStatus(msg) { if (status) status.textContent = msg; }

    function serve() {
      if (!theme) return Promise.reject(new Error('unknown theme'));
      try { return Promise.resolve(themeDraw(theme)); }
      catch (e) { return Promise.reject(e); }
    }

    function stumble() {
      if (!stage || drawPending(stage)) return;
      setStatus('Dealing from the theme\u2026');
      waitForDraw(stage, serve(), true).then(function (card) {
        setStatus('');
        renderThemeCard(stage, card);
      }).catch(function () {
        setStatus('The shelf is empty somewhere. Try again?');
        stage.innerHTML = '';
      });
    }

    if (btn) btn.addEventListener('click', stumble);

    if (stage && theme) {
      try {
        renderThemeCard(stage, themeDraw(theme));
      } catch (e) {
        setStatus('The shelf is empty somewhere. Try again?');
      }
    }

    if (deckRoot && theme) {
      renderDeckList(deckRoot, shuffle(themeUnion(theme)).slice(0, 5), true);
      var openBtn = $('#st-open-deck');
      if (openBtn) openBtn.setAttribute('href', '/stumble/browse/');
    }
  }

  /* ---------- home ---------- */
  function initHome() {
    var tiles = $('#st-tiles');
    if (tiles) {
      tiles.innerHTML = CHANNELS.map(function (c) {
        var badge;
        if (c.id === 'archive') {
          badge = ARCHIVE_LANES.length + ' lanes \u00b7 live';
        } else {
          var count = c.id === 'surprise' ? Object.keys(DECKS).reduce(function (total, id) {
            return total + DECKS[id].length;
          }, 0) : (DECKS[c.id] || []).length;
          badge = count + ' finds';
        }
        return '<li><a class="st-tile" href="/stumble/' + esc(c.id) + '/">' +
          '<h2>' + channelIcon(c.id) + esc(c.name) + '</h2><p>' + esc(c.tile) + '</p>' +
          '<span class="st-tile__count" aria-hidden="true">' + badge + '</span></a></li>';
      }).join('');
      tiles.innerHTML += '<li><a class="st-tile" href="/stumble/themes/">' +
        '<h2>' + channelIcon('themes') + 'Themes</h2><p>Eight rabbit holes with a theme: game nights, deep space, spooky season.</p>' +
        '<span class="st-tile__count" aria-hidden="true">8 themes</span></a></li>';
      var savedN = loadLikes().length;
      tiles.innerHTML += '<li><a class="st-tile" href="/stumble/likes/">' +
        '<h2>Saved</h2><p>' + (savedN === 0
          ? 'Nothing saved yet \u2014 go find something.'
          : savedN + (savedN === 1 ? ' find saved.' : ' finds saved.')) + '</p>' +
        '<span class="st-tile__count" aria-hidden="true">' + savedN + ' saved</span></a></li>';
      $all('li', tiles).forEach(function (li, i) {
        li.style.animationDelay = (i * 40) + 'ms';
      });
    }
    var surpriseBtn = $('#st-surprise');
    var slot = $('#st-next');
    if (slot) renderCard(slot, deckCard(pick(Object.keys(DECKS))));
    if (surpriseBtn && slot) {
      surpriseBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (drawPending(slot)) return;
        var run;
        try { run = surpriseT1(); }
        catch (e) { run = Promise.reject(e); }
        waitForDraw(slot, run, true).then(function (card) {
          renderDraw(slot, card);
        }).catch(function () {
          try { renderDraw(slot, deckCard(pick(SURPRISE_ORDER))); }
          catch (e2) { slot.innerHTML = '<p class="st-status">The deck is empty somewhere. Try again?</p>'; }
        });
      });
    }
    var dailyStage = $('#st-daily-card');
    if (dailyStage) {
      var iso = dailyISO();
      var dateEl = $('#st-daily-date');
      if (dateEl) dateEl.textContent = dailyTitle(iso);
      var today = dailyPick(iso);
      var chEl = $('#st-daily-ch');
      if (today) {
        if (chEl) {
          chEl.innerHTML = 'More from <a href="/stumble/' + esc(today.ch) + '/">' +
            esc(channelName(today.ch)) + '</a> &rarr;';
        }
        renderCard(dailyStage, today);
      } else {
        dailyStage.innerHTML = '<p class="st-status">The deck is empty somewhere. Try again?</p>';
      }
    }
    var preview = $('#st-likes-list');
    if (preview) {
      var likes = loadLikes().slice(0, 3);
      if (!likes.length) {
        preview.innerHTML = '<p style="margin:0">Nothing saved yet. Hit \u201cSave it\u201d on anything good.</p>';
      } else {
        preview.innerHTML = '<ul>' + likes.map(function (c) {
          return c.u
            ? '<li><a href="' + esc(c.u) + '">' + esc(c.t) + '</a></li>'
            : '<li>' + esc(c.t) + '</li>';
        }).join('') + '</ul>';
      }
    }
  }

  /* ---------- stumble of the day: one stocked card per local date ---------- */
  var WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  function dailyISO(d) {
    d = d || new Date();
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  }

  function dailyTitle(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return iso;
    var dt = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    return WEEKDAYS_FULL[dt.getDay()] + ', ' + MONTHS_FULL[parseInt(p[1], 10) - 1] + ' ' + parseInt(p[2], 10);
  }

  function hashString(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function dailyPool() {
    var out = [];
    CHANNELS.forEach(function (c) {
      (DECKS[c.id] || []).forEach(function (raw) {
        out.push({ id: raw.id, ch: c.id, t: raw.t, b: raw.b, u: raw.u });
      });
    });
    return out;
  }

  function dailyPick(iso) {
    var pool = dailyPool();
    if (!pool.length) return null;
    return pool[hashString(String(iso)) % pool.length];
  }

  window.STUMBLE_DAILY = {
    dailyISO: dailyISO, dailyTitle: dailyTitle,
    hashString: hashString, dailyPool: dailyPool, dailyPick: dailyPick
  };

  /* ---------- likes page ---------- */
  function initLikes() {
    var root = $('#st-likes-root');
    var copyBtn = $('#st-copy');
    function draw() {
      var likes = loadLikes();
      if (copyBtn) copyBtn.hidden = !likes.length;
      if (!likes.length) {
        root.innerHTML = '<div class="st-empty"><p style="margin:0 0 0.75rem">No saves yet. Go press some buttons.</p>' +
          '<a class="st-btn st-btn--ghost" href="/stumble/">Back to Stumble</a></div>';
        return;
      }
      root.innerHTML = likes.map(function (c) {
        var title = c.u
          ? '<h3><a href="' + esc(c.u) + '">' + esc(c.t) + '</a></h3>'
          : '<h3>' + esc(c.t) + '</h3>';
        return '<div class="st-like-row"><div class="st-like-row__body">' +
          '<p class="st-mini__ch">' + esc(channelName(c.ch)) + '</p>' +
          title +
          '<p>' + esc(c.b) + '</p></div>' +
          '<button type="button" class="st-like-btn" data-unlike="' + esc(c.id) + '">Remove</button></div>';
      }).join('');
      $all('[data-unlike]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          saveLikes(loadLikes().filter(function (c) { return c.id !== b.getAttribute('data-unlike'); }));
          draw();
        });
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = loadLikes().map(function (c) { return c.u ? c.t + ' \u2014 ' + c.u : c.t + ' (made up on the spot)'; }).join('\n');
        function done() { copyBtn.textContent = 'Copied!'; setTimeout(function () { copyBtn.textContent = 'Copy list'; }, 2000); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
        } else { fallbackCopy(text); done(); }
      });
    }
    draw();
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { window.prompt('Copy your saves:', text); }
  }

  /* ---------- browse page ---------- */
  function initBrowse() {
    var chipsRoot = $('#st-chips');
    var search = $('#st-search');
    var list = $('#st-list');
    var params = {};
    try {
      window.location.search.replace(/^\?/, '').split('&').forEach(function (pair) {
        var kv = pair.split('=');
        if (kv[0]) params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
      });
    } catch (e) { /* no params */ }
    var active = params.channel || 'all';
    var activeTag = 'all';
    var query = '';

    function allCards() {
      var out = [];
      Object.keys(DECKS).forEach(function (ch) {
        (DECKS[ch] || []).forEach(function (c) {
          out.push({ id: c.id, ch: ch, t: c.t, b: c.b, u: c.u, g: c.g || [] });
        });
      });
      return out;
    }

    function allTags() {
      var seen = {};
      all.forEach(function (c) { c.g.forEach(function (t) { seen[t] = true; }); });
      return Object.keys(seen).sort();
    }

    var all = allCards();

    function drawChips() {
      var chips = [{ id: 'all', name: 'All' }].concat(CHANNELS.filter(function (c) { return c.id !== 'surprise'; }));
      chipsRoot.innerHTML = chips.map(function (c) {
        return '<button type="button" class="st-chip" data-chip="' + esc(c.id) + '" aria-pressed="' +
          (c.id === active ? 'true' : 'false') + '">' + esc(c.name) + '</button>';
      }).join('');
      $all('[data-chip]', chipsRoot).forEach(function (b) {
        b.addEventListener('click', function () {
          active = b.getAttribute('data-chip');
          $all('[data-chip]', chipsRoot).forEach(function (x) {
            x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
          });
          drawList();
        });
      });
    }

    function drawTags() {
      var root = $('#st-tags');
      if (!root) return;
      var tags = ['all'].concat(allTags());
      root.innerHTML = tags.map(function (t) {
        return '<button type="button" class="st-chip" data-tag="' + esc(t) + '" aria-pressed="' +
          (t === activeTag ? 'true' : 'false') + '">' + (t === 'all' ? 'All tags' : esc(t)) + '</button>';
      }).join('');
      $all('[data-tag]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          activeTag = b.getAttribute('data-tag');
          $all('[data-tag]', root).forEach(function (x) {
            x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
          });
          drawList();
        });
      });
    }

    function drawList() {
      var q = query.trim().toLowerCase();
      var cards = all.filter(function (c) {
        if (active !== 'all' && c.ch !== active) return false;
        if (activeTag !== 'all' && c.g.indexOf(activeTag) < 0) return false;
        if (q && (c.t + ' ' + c.b).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      if (!cards.length) {
        list.innerHTML = '<li class="st-empty">Nothing matches. Try fewer words, or more chaos.</li>';
        return;
      }
      renderDeckList(list, cards, active === 'all');
    }

    if (search) {
      search.addEventListener('input', function () { query = search.value; drawList(); });
    }
    var resetBtn = $('#st-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        active = 'all';
        activeTag = 'all';
        query = '';
        if (search) search.value = '';
        drawChips();
        drawTags();
        drawList();
      });
    }
    drawChips();
    drawTags();
    drawList();
  }

  var CHANNEL_GLYPHS = {
    surprise: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M12 12h.01M16 16h.01"/>',
    blogs: '<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5"/>',
    code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
    play: '<path d="M7 7h10c2 0 3 2 4 5s1 5-1 5c-1 0-3-3-4-3H8c-1 0-3 3-4 3-2 0-2-2-1-5s2-5 4-5Zm0 4h4m-2-2v4m6-2h.01m3 0h.01"/>',
    learn: '<path d="M9 18h6m-5 3h4M12 3a5 5 0 0 0-3 9c1 .8 1 1.5 1 3h4c0-1.5 0-2.2 1-3a5 5 0 0 0-3-9Z"/>',
    media: '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 13h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 2 2 0 0 1-2-2Zm16 0h-2a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2 2 2 0 0 0 2-2Z"/>',
    weird: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    dark: '<path d="M21 13.5A9 9 0 1 1 10.5 3 8 8 0 0 0 21 13.5Z"/>',
    archive: '<path d="M4 8v12h16V8M3 4h18v4H3zm6 8h6"/>',
    taste: '<path d="M4 16h16M5 16a7 7 0 0 1 14 0M12 6V4m-2 4h4"/>',
    cosmos: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/>',
    words: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2Zm0 0v14"/>',
    themes: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'
  };

  function channelIcon(ch) {
    return '<svg class="st-channel-icon" data-channel-icon="' + esc(ch) +
      '" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65"' +
      ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      CHANNEL_GLYPHS[ch] + '</svg>';
  }

  /* ---------- init ---------- */
  function init() {
    var page = document.body.getAttribute('data-stumble-page');
    if (!page) return;
    if (page === 'home') initHome();
    else if (page === 'likes') initLikes();
    else if (page === 'browse') initBrowse();
    else if (page.indexOf('theme-') === 0) initTheme(page.slice(6));
    else {
      var eyebrow = $('.st-hero .st-eyebrow');
      if (eyebrow && CHANNEL_GLYPHS[page]) {
        eyebrow.setAttribute('data-channel-icon', page);
        eyebrow.insertAdjacentHTML('afterbegin', channelIcon(page));
      }
      initChannel(page);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else { init(); }
})();
