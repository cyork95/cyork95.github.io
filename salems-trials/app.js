/* ============================================================================
   SALEM'S TRIALS — deterministic engine + mixed-AI spectator sim (vanilla JS)
   AI via OpenRouter only (browser -> https://openrouter.ai/api/v1).
   Key lives in memory/sessionStorage. No servers, no other providers.
   ========================================================================== */

/* --------------------------------------------------------------------------
   MODEL_CONFIG — every model ID the game may call, in ONE place.
   Chosen Dec 2026 from OpenRouter's public catalogue
   (https://openrouter.ai/api/v1/models), spread across Anthropic, OpenAI,
   Google, and open-weight families (Qwen / DeepSeek / Mistral).
   -------------------------------------------------------------------------- */
var MODEL_CONFIG = {
  // Current flagships. Dear, and opinionated.
  ALL_STARS: [
    'anthropic/claude-opus-5.6',
    'openai/gpt-6.3-astra',
    'google/gemini-4-carbon',
    'qwen/qwen4-max'
  ],
  // Mid-tier worthies. The sensible pew.
  STANDARD: [
    'anthropic/claude-sonnet-5.6',
    'openai/gpt-6.2-sol',
    'google/gemini-4-hydrogen',
    'mistralai/mistral-large-4-0'
  ],
  // Cheap and fast. The rabble — beloved, voluble, wrong.
  CHAOS: [
    'anthropic/claude-haiku-5.5',
    'openai/gpt-6-luna',
    'deepseek/deepseek-v4.1-flash-1214',
    'qwen/qwen4-35b-a3b'
  ],
  // Toggle mode: every seat a Claude.
  CLAUDE_ONLY: [
    'anthropic/claude-opus-5.6',
    'anthropic/claude-sonnet-5.6',
    'anthropic/claude-haiku-5.5'
  ]
};

/* Static per-token USD prices (prompt in, completion out), fallback when the
   live catalogue fetch fails. From the Dec 2026 catalogue at build time. */
var STATIC_PRICES = {
  'anthropic/claude-opus-5.6':        { prompt: 0.000004,     completion: 0.00002 },
  'anthropic/claude-sonnet-5.6':      { prompt: 0.000002,     completion: 0.00001 },
  'anthropic/claude-haiku-5.5':       { prompt: 0.0000001,    completion: 0.0000005 },
  'openai/gpt-6.3-astra':             { prompt: 0.000008,     completion: 0.00004 },
  'openai/gpt-6.2-sol':               { prompt: 0.000002,     completion: 0.00001 },
  'openai/gpt-6-luna':                { prompt: 0.0000001,    completion: 0.0000005 },
  'google/gemini-4-carbon':           { prompt: 0.000004,     completion: 0.00002 },
  'google/gemini-4-hydrogen':         { prompt: 0.0000015,    completion: 0.0000075 },
  'qwen/qwen4-max':                   { prompt: 0.000001425,  completion: 0.000004275 },
  'qwen/qwen4-35b-a3b':               { prompt: 0.00000002,   completion: 0.00000015 },
  'deepseek/deepseek-v4.1-flash-1214':{ prompt: 0.00000002,   completion: 0.0000001 },
  'mistralai/mistral-large-4-0':       { prompt: 0.0000007,    completion: 0.0000021 }
};
var LIVE_PRICES = null; // fetched at runtime from the catalogue when possible

/* ---------------- deterministic RNG (mulberry32) ---------------- */
function RNG(seed) {
  var s = (seed >>> 0) || 1;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    var t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, rand) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(rand() * (i + 1));
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

/* ---------------- roles & table compositions (see ROLES.md) ---------------- */
var FACTION_OF = {
  Jailor: 'town', Doctor: 'town', Bodyguard: 'town', Sheriff: 'town',
  Investigator: 'town', Lookout: 'town', Veteran: 'town', Vigilante: 'town',
  Escort: 'town', Medium: 'town', Retributionist: 'town', Mayor: 'town', Citizen: 'town',
  Godfather: 'mafia', Mafioso: 'mafia', Framer: 'mafia', Forger: 'mafia',
  Consigliere: 'mafia', Disguiser: 'mafia', Janitor: 'mafia',
  'Serial Killer': 'neutral', Arsonist: 'neutral', Jester: 'neutral',
  Executioner: 'neutral', Survivor: 'neutral', Witch: 'neutral',
  'Coven Leader': 'coven', 'Hex Master': 'coven', Necromancer: 'coven',
  'Potion Master': 'coven', Medusa: 'coven'
};
// Which roles act at night, and what target shape the engine hands the AI.
var NIGHT_ACTION = {
  Jailor: 'jail', Doctor: 'heal', Bodyguard: 'guard', Sheriff: 'investigate',
  Investigator: 'inspect', Lookout: 'watch', Veteran: 'alert', Vigilante: 'shoot',
  Escort: 'roleblock', Retributionist: 'revive', Godfather: 'factionkill',
  Mafioso: 'factionkill', Framer: 'frame', Forger: 'forge', Consigliere: 'reveal',
  Disguiser: 'disguise', Janitor: 'clean', 'Serial Killer': 'stab',
  Arsonist: 'douse', Survivor: 'vest', Witch: 'control', 'Coven Leader': 'control',
  'Hex Master': 'hex', Necromancer: 'ghoul', 'Potion Master': 'potion', Medusa: 'stonegaze'
};
var COMPOSITIONS = {
  7:  ['Jailor', 'Doctor', 'Sheriff', 'Vigilante', 'Godfather', 'Mafioso', 'Jester'],
  9:  ['Jailor', 'Doctor', 'Sheriff', 'Vigilante', 'Escort', 'Medium',
       'Godfather', 'Mafioso', 'Jester'],
  11: ['Jailor', 'Doctor', 'Sheriff', 'Vigilante', 'Escort', 'Medium', 'Lookout',
       'Godfather', 'Mafioso', 'Framer', 'Jester'],
  15: ['Jailor', 'Doctor', 'Sheriff', 'Vigilante', 'Escort', 'Medium', 'Lookout',
       'Investigator', 'Bodyguard', 'Godfather', 'Mafioso', 'Framer', 'Consigliere',
       'Jester', 'Serial Killer'],
  30: ['Jailor', 'Doctor', 'Doctor', 'Bodyguard', 'Bodyguard', 'Sheriff',
       'Investigator', 'Lookout', 'Veteran', 'Vigilante', 'Escort', 'Medium',
       'Retributionist', 'Mayor', 'Citizen', 'Citizen',
       'Godfather', 'Mafioso', 'Mafioso', 'Framer', 'Consigliere', 'Janitor',
       'Coven Leader', 'Hex Master', 'Necromancer', 'Potion Master', 'Medusa',
       'Serial Killer', 'Arsonist', 'Jester']
};
var SALEM_NAMES = ['Abigail', 'Goody', 'Mercy', 'Deliverance', 'Hopestill',
  'Increase', 'Cotton', 'Parris', 'Tituba', 'Ann', 'Prudence', 'Thankful',
  'Ezekiel', 'Obadiah', 'Temperance', 'Silas', 'Ruth', 'Amos', 'Charity',
  'Nehemiah', 'Patience', 'Phineas', 'Remember', 'Submit', 'Waitstill',
  'Experience', 'Mindwell', 'Fearnot', 'Desire', 'Preserved'];
var MODEL_BADGE = {
  anthropic: 'Claude', openai: 'GPT', google: 'Gemini', qwen: 'Qwen',
  deepseek: 'DeepSeek', mistralai: 'Mistral', 'x-ai': 'Grok', meta: 'Llama'
};
function modelFamily(id) { return (id || 'scripted').split('/')[0]; }
function modelBadge(id) {
  if (!id) return 'Script';
  var f = modelFamily(id);
  return MODEL_BADGE[f] || f;
}

/* ---------------- game state ---------------- */
var G = null; // the game
var UI = { speed: 1, paused: false, useKey: false };

function newGame(size, castIds, seed) {
  var rand = RNG(seed);
  var comp = COMPOSITIONS[size].slice();
  shuffle(comp, rand);
  var names = shuffle(SALEM_NAMES.slice(), rand);
  var players = comp.map(function (role, i) {
    return {
      seat: i, name: names[i % names.length] + (i >= names.length ? ' ' + (Math.floor(i / names.length) + 1) : ''),
      role: role, faction: FACTION_OF[role],
      model: castIds[i % castIds.length],
      alive: true, will: '', deathNote: '',
      jailed: false, healed: false, guardedBy: -1, blocked: false,
      framed: false, doused: false, hexed: false, vests: role === 'Survivor' ? 3 : 0,
      alert: false, bullets: role === 'Vigilante' ? 2 : 0,
      revealed: false, votes: 0, target: null, execTarget: null,
      disguised: false, cleaned: false, forgedWill: null,
      privateThought: '', claim: null
    };
  });
  // Executioner secret target (first living town, if any Executioner exists)
  players.forEach(function (p) {
    if (p.role === 'Executioner') {
      var towns = players.filter(function (q) { return q.faction === 'town'; });
      p.execTarget = towns.length ? towns[Math.floor(rand() * towns.length)].seat : null;
    }
  });
  return {
    size: size, seed: seed, rand: rand, players: players,
    day: 0, phase: 'night', over: false, winner: null,
    log: [], summary: '', mafiaChat: [], covenChat: [], deadChat: [],
    cost: 0, calls: 0, turningPoint: '', maxCycles: 12,
    jesterWin: null, execWin: null, history: []
  };
}
function living(gs) { return gs.players.filter(function (p) { return p.alive; }); }
function seatName(gs, seat) { return gs.players[seat].name; }

/* ---------------- OpenRouter client (browser -> api, key in sessionStorage) ---------------- */
var OR_URL = 'https://openrouter.ai/api/v1/chat/completions';
function apiKey() { return (sessionStorage.getItem('st_key') || ''); }

function priceFor(model) {
  if (LIVE_PRICES && LIVE_PRICES[model]) return LIVE_PRICES[model];
  if (STATIC_PRICES[model]) return STATIC_PRICES[model];
  return { prompt: 0.000002, completion: 0.00001 }; // cautious default
}
function fetchLivePrices() {
  return fetch('https://openrouter.ai/api/v1/models')
    .then(function (r) { return r.json(); })
    .then(function (j) {
      var map = {};
      (j.data || []).forEach(function (m) {
        map[m.id] = {
          prompt: parseFloat(m.pricing.prompt || 0),
          completion: parseFloat(m.pricing.completion || 0)
        };
      });
      LIVE_PRICES = map;
      return true;
    })
    .catch(function () { return false; });
}
/* One structured call. Any failure / timeout / unparseable output -> null,
   and the engine falls back. The game never hangs on a model. */
function orCall(model, system, user, timeoutMs) {
  var key = apiKey();
  if (!key) return Promise.resolve(null); // scripted stand-ins
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 25000);
  return fetch(OR_URL, {
    method: 'POST', signal: ctrl.signal,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + key,
      'HTTP-Referer': 'https://yorkdevelops.com/salems-trials/',
      'X-Title': "Salem's Trials"
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      temperature: 0.9, max_tokens: 400,
      response_format: { type: 'json_object' }
    })
  })
    .then(function (r) { clearTimeout(timer); return r.json(); })
    .then(function (j) {
      var c = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      var u = (j.usage) || { prompt_tokens: 0, completion_tokens: 0 };
      trackCost(model, u.prompt_tokens || 0, u.completion_tokens || 0);
      if (!c) return null;
      try { return JSON.parse(c); } catch (e) {
        var m = c.match(/\{[\s\S]*\}/);
        if (m) { try { return JSON.parse(m[0]); } catch (e2) { return null; } }
        return null;
      }
    })
    .catch(function () { clearTimeout(timer); return null; });
}
function trackCost(model, promptToks, compToks) {
  var p = priceFor(model);
  if (G) {
    G.cost += promptToks * p.prompt + compToks * p.completion;
    G.calls += 1;
    paintCost();
  }
}
/* Pre-run estimate: calls per game x blended tokens x live/static prices. */
function estimateCost(size, castIds) {
  var perCycleCalls = size * 2 + 4; // night + discussion + accusation + trial-ish
  var cycles = Math.min(6, G && G.maxCycles || 6);
  var totalCalls = perCycleCalls * cycles;
  var perCallPrompt = size >= 30 ? 900 : 1400; // Bedlam gets summaries
  var perCallComp = 160;
  var perSeat = castIds.map(function (m) {
    var p = priceFor(m);
    return totalCalls / castIds.length * (perCallPrompt * p.prompt + perCallComp * p.completion);
  });
  var total = perSeat.reduce(function (a, b) { return a + b; }, 0);
  return { total: total, calls: Math.round(totalCalls) };
}

/* ---------------- scripted stand-ins (no key: free, deterministic) ---------------- */
function standIn(pick, gs, p, legal, kind) {
  var r = gs.rand();
  function rnd(list) { return list[Math.floor(gs.rand() * list.length) % list.length]; }
  if (pick) return pick;
  if (kind === 'night') {
    if (!legal || !legal.length) return { target: -1 };
    var foes = legal.filter(function (s) {
      var q = gs.players[s];
      return q.faction !== p.faction && !(p.faction === 'town' && q.faction === 'neutral' && (q.role === 'Jester' || q.role === 'Survivor' || q.role === 'Executioner'));
    });
    var pool = foes.length && r() < 0.75 ? foes : legal;
    return { target: rnd(pool) };
  }
  if (kind === 'speech') {
    var lines = [
      'I have watched, and I have marked thee. The guilty squirm when the fire pops.',
      'A quiet day makes a loud night. Someone here is lying through their teeth.',
      'I say we press the silent ones. The innocent love to talk.',
      'My dreams were full of crows. One of them wore thy face.',
      'Thee over there — thou hast the look of one who dines with the devil.'
    ];
    return { text: rnd(lines), thought: 'Trust no one; survive the vote.', accuse: -1 };
  }
  if (kind === 'accuse') return { accuse: rnd(legal) };
  if (kind === 'defense') return { text: 'Good souls, I am but a humble ' + p.role + ', wrongly taken. Spare me and I shall serve thee.' };
  if (kind === 'vote') return { vote: r() < 0.55 ? 'guilty' : 'innocent' };
  if (kind === 'will') return { will: p.name + ', ' + p.role + '. ' + 'I kept my counsel and did my duty.' };
  if (kind === 'deathnote') return { note: 'The night provides.' };
  return {};
}

/* ---------------- prompts (structured JSON demanded, evil may fake wills) ---------------- */
function baseDossier(gs, p) {
  var mates = gs.players.filter(function (q) {
    return q.alive && q.seat !== p.seat && q.faction === p.faction &&
      (p.faction === 'mafia' || p.faction === 'coven');
  }).map(function (q) { return q.name + ' (seat ' + q.seat + ')'; });
  var ctx = gs.size >= 30 ? gs.summary : gs.history.slice(-6).join('\n');
  return 'Thou art ' + p.name + ', secretly a ' + p.role + ' (' + p.faction + ') in ' +
    "Salem's Trials, a social-deduction game. Day 'tis spoken in period voice with " +
    'dry gallows humour. ' +
    (mates.length ? 'Thy secret fellows: ' + mates.join(', ') + '. ' : '') +
    'Recent events:\n' + (ctx || '(nothing yet)') +
    '\nThy will so far: ' + (p.will || '(blank)') +
    '\nEvil roles may write FALSE wills to mislead the town — do, if it serveth thee.';
}
function askNight(gs, p, legalTargets) {
  var sys = 'Thou playest social deduction. Answer ONLY as JSON: {"target": <seat number or -1 to pass>, "thought": "<private thought>", "note": "<short death note to pin on thy victim, if thou killest — else empty>"}';
  var usr = baseDossier(gs, p) + '\nNight falls. Thy role: ' + p.role +
    '. Legal targets (seat numbers): [' + legalTargets.join(', ') +
    ']. Choose wisely; illegal numbers are ignored and a random legal target is used.';
  return orCall(p.model, sys, usr, gs.size >= 30 ? 20000 : 25000).then(function (o) {
    if (o && typeof o.target === 'number' && (o.target === -1 || legalTargets.indexOf(o.target) >= 0)) {
      if (o.thought) p.privateThought = String(o.thought).slice(0, 300);
      if (typeof o.note === 'string' && o.note.length > 2) p.pendingNote = String(o.note).slice(0, 140);
      return o.target;
    }
    var s = standIn(null, gs, p, legalTargets, 'night');
    return s.target;
  });
}

/* Investigative roles learn at dawn (private: god-view thoughts only) */
function learningsNight(gs, choices) {
  function note(p, text) {
    p.privateThought = (p.privateThought ? p.privateThought + ' ' : '') + text;
    say('<span class="thought">' + esc(p.name) + ' learneth: ' + esc(text) + '</span>', 'thought');
  }
  gs.players.forEach(function (x) {
    if (!x.alive || x.blocked) return;
    var t = choices[x.seat];
    var q = gs.players[t];
    if (t == null || t < 0 || !q) return;
    if (x.role === 'Sheriff') {
      var sus = (q.faction === 'mafia' || q.faction === 'coven' ||
        q.role === 'Serial Killer' || q.role === 'Arsonist' || q.role === 'Witch' || q.framed) &&
        q.role !== 'Godfather' && !q.disguised;
      note(x, q.name + ' seemeth ' + (sus ? 'SUSPICIOUS.' : 'not suspicious.'));
    } else if (x.role === 'Investigator' || x.role === 'Consigliere') {
      note(x, q.name + (x.role === 'Consigliere' ? ' IS ' + q.role + '.' : ' smelleth of: ' +
        (q.faction === 'town' ? 'Town craft.' : q.faction === 'mafia' ? 'Mafia dealings.' :
          q.faction === 'coven' ? 'Coven witchery.' : 'Neutral strangeness.')));
    } else if (x.role === 'Lookout') {
      var visitors = [];
      Object.keys(choices).forEach(function (k) {
        if (+k !== x.seat && choices[k] === t && gs.players[+k].alive) visitors.push(gs.players[+k].name);
      });
      note(x, visitors.length ? q.name + ' was visited by: ' + visitors.join(', ') + '.' : 'none visited ' + q.name + '.');
    }
  });
  // killers pin death notes on their victims
  var killers = gs.players.filter(function (x) {
    return x.alive && x.pendingNote &&
      (x.role === 'Serial Killer' || x.role === 'Arsonist' || x.faction === 'mafia' || x.faction === 'coven');
  });
  if (killers.length) {
    var n = killers[0].pendingNote;
    killers.forEach(function (x) { x.pendingNote = null; });
    return n;
  }
  return null;
}
function askSpeech(gs, p) {
  var sys = 'Thou playest social deduction. Answer ONLY as JSON: {"text": "<one or two sentences, period voice>", "thought": "<private thought>", "accuse": <seat number or -1>}';
  var usr = baseDossier(gs, p) + '\nDay ' + gs.day + ' discussion. Speak briefly, then name whom thou suspectest (or -1).';
  return orCall(p.model, sys, usr, 25000).then(function (o) {
    if (o && typeof o.text === 'string') {
      if (o.thought) p.privateThought = String(o.thought).slice(0, 300);
      return { text: String(o.text).slice(0, 400), accuse: (typeof o.accuse === 'number' ? o.accuse : -1) };
    }
    return standIn(null, gs, p, null, 'speech');
  });
}
function askDefense(gs, p) {
  var sys = 'Answer ONLY as JSON: {"text": "<thy defense, one or two sentences, period voice>"}';
  var usr = baseDossier(gs, p) + '\nThou standest accused in the dock. Defend thyself!';
  return orCall(p.model, sys, usr, 25000).then(function (o) {
    if (o && typeof o.text === 'string') return String(o.text).slice(0, 400);
    return standIn(null, gs, p, null, 'defense').text;
  });
}
function askVote(gs, p, accused) {
  var sys = 'Answer ONLY as JSON: {"vote": "guilty" | "innocent"}';
  var usr = baseDossier(gs, p) + '\nThe accused is ' + accused.name +
    ' (seat ' + accused.seat + '). Vote guilty or innocent.';
  return orCall(p.model, sys, usr, 20000).then(function (o) {
    if (o && (o.vote === 'guilty' || o.vote === 'innocent')) return o.vote;
    return standIn(null, gs, p, null, 'vote').vote;
  });
}

/* ---------------- night resolution (fixed deterministic order) ---------------- */
function legalNightTargets(gs, p) {
  return living(gs).filter(function (q) { return q.seat !== p.seat; }).map(function (q) { return q.seat; });
}
function resolveNight(gs, choices) {
  // choices: {seat: targetSeat}
  var i, p, q;
  gs.players.forEach(function (x) {
    x.jailed = false; x.healed = false; x.guardedBy = -1; x.blocked = false;
    x.framed = false; x.alert = false;
  });
  // 1. jail
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Jailor' && choices[x.seat] != null && choices[x.seat] >= 0) {
      q = gs.players[choices[x.seat]];
      if (q && q.alive) { q.jailed = true; q.blocked = true; }
    }
  });
  // 2. roleblock (Escort) — needs own choice; simplified: escort blocks chosen
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Escort' && !x.blocked && choices[x.seat] >= 0) {
      q = gs.players[choices[x.seat]];
      if (q && q.alive && !q.jailed) q.blocked = true;
    }
  });
  // 2b. control (Witch / Coven Leader): the victim's action slides to another seat
  gs.players.forEach(function (x) {
    if (!x.alive || x.blocked) return;
    if ((x.role === 'Witch' || x.role === 'Coven Leader') && choices[x.seat] >= 0) {
      var v = gs.players[choices[x.seat]];
      if (v && v.alive && v.seat !== x.seat) {
        var others = living(gs).filter(function (o) { return o.seat !== v.seat && o.seat !== x.seat; })
          .map(function (o) { return o.seat; });
        if (others.length) choices[v.seat] = others[Math.floor(gs.rand() * others.length)];
      }
    }
  });
  // helper: attack one player, honouring heal/guard/vest/alert/immunity
  function attack(victim, attackerName, deaths, opts) {
    if (!victim || !victim.alive) return;
    if (victim.jailed && !(opts && opts.pierceJail)) return;
    if (victim.alert) {
      kill(opts && opts.attackerSeat != null ? gs.players[opts.attackerSeat] : null,
        'was hacked apart visiting an alert Veteran', deaths);
      return;
    }
    if (victim.vests > 0) { victim.vests--; return; }
    if (victim.role === 'Godfather' || victim.role === 'Serial Killer' || victim.role === 'Arsonist') return; // immune
    if (victim.healed || victim.guardedBy >= 0) return;
    kill(victim, 'was slain by ' + attackerName, deaths);
  }
  function kill(v, how, deaths) {
    if (!v || !v.alive) return;
    v.alive = false;
    deaths.push({ p: v, how: how });
  }
  var deaths = [];
  // 3. protection
  gs.players.forEach(function (x) {
    if (!x.alive || x.blocked) return;
    var t = choices[x.seat];
    if (x.role === 'Doctor' && t >= 0 && gs.players[t] && gs.players[t].alive) gs.players[t].healed = true;
    if (x.role === 'Bodyguard' && t >= 0 && gs.players[t] && gs.players[t].alive) gs.players[t].guardedBy = x.seat;
    if (x.role === 'Survivor' && t === x.seat && x.vests > 0) x.vests--; // vest night
    if (x.role === 'Veteran' && t === x.seat) x.alert = true; // self-target = alert
  });
  // 4. kills — Veteran counters handled in attack(); Bodyguard revenge after
  var mafiaKill = -1;
  ['Mafioso', 'Godfather', 'Framer', 'Consigliere', 'Forger', 'Disguiser', 'Janitor'].forEach(function (r) {
    if (mafiaKill >= 0) return;
    var m = gs.players.filter(function (x) { return x.alive && x.role === r && !x.blocked; })[0];
    if (m && choices[m.seat] >= 0) mafiaKill = choices[m.seat];
  });
  var covenKill = -1;
  gs.players.filter(function (x) { return x.alive && x.faction === 'coven' && !x.blocked; })
    .sort(function (a, b) { return a.seat - b.seat; })
    .forEach(function (m) { if (covenKill < 0 && choices[m.seat] >= 0) covenKill = choices[m.seat]; });
  gs.players.forEach(function (x) {
    if (!x.alive || x.blocked) return;
    var t = choices[x.seat];
    if (x.role === 'Vigilante' && x.bullets > 0 && t >= 0) {
      x.bullets--;
      attack(gs.players[t], 'a Vigilante', deaths, { attackerSeat: x.seat });
    }
    if (x.role === 'Serial Killer' && t >= 0) attack(gs.players[t], 'a Serial Killer', deaths, { attackerSeat: x.seat });
    if (x.role === 'Arsonist' && t >= 0) {
      if (t === x.seat) { // ignite
        gs.players.forEach(function (v) {
          if (v.doused && v.alive) { v.doused = false; attack(v, 'an Arsonist’s fire', deaths, { attackerSeat: x.seat }); }
        });
      } else if (gs.players[t]) gs.players[t].doused = true;
    }
    if (x.role === 'Jailor' && x.execTarget === x.seat) { /* execution via jail UI: skip */ }
  });
  // Jailor execution flag: choice target + jailExecute marker (simplified: jailor
  // choice of own seat number +1000 means execute prisoner) — handled by UI never
  // setting it; stand-ins never execute. Real executions come from faction kills:
  if (mafiaKill >= 0 && gs.players[mafiaKill]) attack(gs.players[mafiaKill], 'the Mafia', deaths, {});
  if (covenKill >= 0 && gs.players[covenKill]) attack(gs.players[covenKill], 'the Coven', deaths, {});
  // Hex Master: hex the chosen; final rite when all living non-Coven are hexed
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Hex Master' && !x.blocked && choices[x.seat] >= 0 && gs.players[choices[x.seat]]) {
      gs.players[choices[x.seat]].hexed = true;
    }
  });
  // Medusa: her gaze kills and leaves no face, no papers
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Medusa' && !x.blocked && choices[x.seat] >= 0) {
      var mt = gs.players[choices[x.seat]];
      var before = deaths.length;
      attack(mt, 'the Medusa’s gaze', deaths, { attackerSeat: x.seat });
      if (deaths.length > before && mt) mt.cleaned = true;
    }
  });
  var hexAlive = gs.players.some(function (x) { return x.alive && x.role === 'Hex Master'; });
  if (hexAlive) {
    var unhexed = living(gs).filter(function (x) { return x.faction !== 'coven' && !x.hexed; });
    if (unhexed.length === 0 && living(gs).some(function (x) { return x.faction !== 'coven'; })) {
      living(gs).filter(function (x) { return x.faction !== 'coven'; }).forEach(function (x) {
        kill(x, 'was unmade by the final rite', deaths);
      });
    }
  }
  // Forger: rewrite the will of one corpse from tonight
  var FORGED = [
    'I always trusted the quiet ones. Follow my lead, even past death.',
    'The Doctor is with the Mafia. Hang them tomorrow. — writ in my hand',
    'Forgive me. I was the Jester all along. Ha.'
  ];
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Forger' && !x.blocked && choices[x.seat] >= 0) {
      var corpse = deaths.filter(function (d) { return d.p.seat === choices[x.seat]; })[0];
      if (corpse) corpse.p.forgedWill = FORGED[Math.floor(gs.rand() * FORGED.length)];
    }
  });
  // Janitor: clean one corpse — no role, no will
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Janitor' && !x.usedClean && choices[x.seat] >= 0) {
      var c2 = deaths.filter(function (d) { return d.p.seat === choices[x.seat]; })[0];
      if (c2) { c2.p.cleaned = true; x.usedClean = true; }
    }
  });
  // Disguiser: take a dead face for the morrow (sheriff sees thee clean)
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Disguiser' && !x.disguised && choices[x.seat] >= 0) {
      var grave = gs.players[choices[x.seat]];
      if (grave && !grave.alive) x.disguised = true;
    }
  });
  // Bodyguard revenge
  gs.players.forEach(function (g) {
    if (g.role === 'Bodyguard' && !g.alive) return;
  });
  gs.players.forEach(function (g) {
    if (g.role !== 'Bodyguard' || !g.alive) return;
    var w = gs.players.filter(function (v) { return v.guardedBy === g.seat && !v.alive; })[0];
    if (w) {
      // find a living attacker of w: simplified — the mafia killer dies too if alive
      var mk = gs.players.filter(function (x) { return x.alive && x.faction === 'mafia'; })[0];
      g.alive = false;
      deaths.push({ p: g, how: 'died guarding ' + w.name });
      if (mk) { mk.alive = false; deaths.push({ p: mk, how: 'was dragged down by a Bodyguard' }); }
    }
  });
  // Retributionist revive (once): the dead town member rises at dawn
  var revived = [];
  gs.players.forEach(function (x) {
    if (x.alive && x.role === 'Retributionist' && !x.usedRevive && choices[x.seat] >= 0) {
      var d = gs.players[choices[x.seat]];
      if (d && !d.alive && d.faction === 'town') {
        d.alive = true; x.usedRevive = true;
        revived.push(d);
      }
    }
  });
  revived.forEach(function (d) { deaths.push({ p: d, how: '__revived__' }); });
  return deaths;
}

/* ---------------- win checks ---------------- */
function checkWinner(gs) {
  var L = living(gs);
  var count = function (f) { return L.filter(function (p) { return p.faction === f; }).length; };
  var town = count('town'), mafia = count('mafia'), coven = count('coven');
  var sk = L.filter(function (p) { return p.role === 'Serial Killer'; }).length;
  var arson = L.filter(function (p) { return p.role === 'Arsonist'; }).length;
  var evil = mafia + coven + sk + arson;
  if (sk === 1 && L.length === 1) return 'Serial Killer';
  if (arson === 1 && L.length === 1) return 'Arsonist';
  if (evil === 0) return 'Town';
  if (mafia > 0 && mafia >= L.length - mafia && coven === 0 && sk === 0 && arson === 0) return 'Mafia';
  if (coven > 0 && coven >= L.length - coven && mafia === 0 && sk === 0 && arson === 0) return 'Coven';
  if (L.length === 0) return 'None — all lie cold';
  if (gs.day >= gs.maxCycles && gs.phase === 'night') {
    // anti-stall: plurality faction takes the town
    if (town >= mafia && town >= coven) return 'Town';
    return mafia >= coven ? 'Mafia' : 'Coven';
  }
  return null;
}

/* Engine-maintained running summary (Bedlam models see this, not the transcript) */
function updateSummary(gs, line) {
  gs.history.push(line);
  if (gs.history.length > 40) gs.history = gs.history.slice(-40);
  var recent = gs.history.slice(-8).join(' ');
  gs.summary = 'Day ' + gs.day + ', ' + living(gs).length + ' alive. Lately: ' + recent;
}

/* ---------------- rendering: ink sprites, scenes, roster, log ---------------- */
var COAT_COLORS = ['#5a3b5c', '#2f4f4f', '#6b4226', '#3b5a2b', '#4a2f2f',
  '#2b3a5c', '#5c5c2b', '#54294f', '#2f5249', '#633517'];
var FACE_BY_FAMILY = {
  anthropic: { skin: '#e8c39e', feat: 'calm eyes, high brow', glyph: 'C' },
  openai: { skin: '#d9a066', feat: 'round spectacles', glyph: 'G' },
  google: { skin: '#c98d5e', feat: 'starry brow', glyph: 'Ge' },
  qwen: { skin: '#e6b88a', feat: 'ink-brush brows', glyph: 'Q' },
  deepseek: { skin: '#dba57c', feat: 'deep-sea gaze', glyph: 'D' },
  mistralai: { skin: '#e3b78f', feat: 'windswept scarf', glyph: 'M' },
  scripted: { skin: '#cbb98f', feat: 'a knowing smirk', glyph: 'S' }
};
function faceOf(model) {
  var f = modelFamily(model || '');
  return FACE_BY_FAMILY[f] || FACE_BY_FAMILY.scripted;
}
function spriteSVG(p, asleep, ghost) {
  var coat = COAT_COLORS[p.seat % COAT_COLORS.length];
  var face = faceOf(p.model);
  var eye = asleep ? 'M32 46 h8 M52 46 h8' : 'o';
  var eyes = asleep
    ? '<path d="M32 46 h8 M52 46 h8" stroke="#3a2a1a" stroke-width="2"/>'
    : '<circle cx="34" cy="46" r="2.4" fill="#2a1c10"/><circle cx="58" cy="46" r="2.4" fill="#2a1c10"/>';
  var body = ghost
    ? '<path d="M28 96 L28 60 Q28 44 46 44 Q64 44 64 60 L64 96 Z" fill="#cfd8dc" opacity="0.55"/>' +
      '<circle cx="46" cy="34" r="11" fill="#eef3f5" opacity="0.6"/>'
    : asleep
    ? '<rect x="18" y="62" width="56" height="26" rx="6" fill="' + coat + '"/>' +
      '<circle cx="46" cy="52" r="11" fill="' + face.skin + '"/>' +
      '<path d="M30 82 q16 8 32 0" stroke="#E8DCC0" stroke-width="3" fill="none"/>'
    : '<path d="M30 96 L30 62 Q30 46 46 46 Q62 46 62 62 L62 96 Z" fill="' + coat + '"/>' +
      '<circle cx="46" cy="36" r="12" fill="' + face.skin + '"/>' +
      '<path d="M34 30 Q46 22 58 30 L58 26 Q46 18 34 26 Z" fill="#241a10"/>';
  return '<svg viewBox="0 0 92 104" role="img" aria-label="' + p.name + '">' + body + eyes +
    '<text x="46" y="80" text-anchor="middle" font-size="13" font-family="Georgia,serif" fill="#1d150c">' +
    face.glyph + '</text></svg>';
}
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function say(html, cls) {
  var log = document.getElementById('courtLog');
  var div = document.createElement('div');
  if (cls) div.className = cls;
  div.innerHTML = html;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}
function paintScene(mode, caption, highlightSeat, accusedSeat) {
  var scene = document.getElementById('scene');
  scene.className = 'scene ' + (mode === 'night' ? 'scene-night' : mode === 'court' ? 'scene-court' : 'scene-day');
  var html = '<div class="scene-caption">' + esc(caption) + '</div>';
  G.players.forEach(function (p) {
    var cls = 'seat' + (p.alive ? '' : ' dead') +
      (p.seat === highlightSeat ? ' speaking' : '') +
      (p.seat === accusedSeat ? ' accused' : '');
    var inner = p.alive
      ? spriteSVG(p, mode === 'night' && !isAwakeAtNight(p), false)
      : spriteSVG(p, false, true);
    html += '<div class="' + cls + '">' + inner +
      '<div class="who">' + esc(p.name) + (p.alive ? '' : ' <span class="ghost">(ghost)</span>') + '</div>' +
      '<div class="badge">' + esc(modelBadge(p.model)) + '</div></div>';
  });
  scene.innerHTML = html;
}
function isAwakeAtNight(p) {
  // god-view shows who is secretly awake: killers & investigators & mafia/coven
  return p.faction === 'mafia' || p.faction === 'coven' ||
    /Jailor|Doctor|Sheriff|Vigilante|Serial Killer|Arsonist|Lookout|Bodyguard/.test(p.role);
}
function paintRoster(reveal) {
  var el = document.getElementById('roster');
  el.innerHTML = '';
  G.players.forEach(function (p) {
    var d = document.createElement('div');
    d.className = 'card-seat' + (p.alive ? '' : ' dead');
    var roleLine = reveal || !p.alive
      ? '<div class="rl">' + esc(p.role) + ' · ' + esc(p.faction) + '</div>'
      : '<div class="rl">role hidden — ' + esc(p.claim || 'no claim yet') + '</div>';
    d.innerHTML = '<div class="nm">' + esc(p.name) + ' <span class="badge">' +
      esc(modelBadge(p.model)) + '</span>' + (p.alive ? '' : ' ☠') + '</div>' + roleLine +
      (p.privateThought ? '<div class="th">thinks: ' + esc(p.privateThought) + '</div>' : '') +
      (p.will && (!p.alive || reveal) ? '<div class="wl">will: ' + esc(p.forgedWill || p.will) + '</div>' : '');
    el.appendChild(d);
  });
}
function paintCost() {
  var el = document.getElementById('costLine');
  if (el && G) el.textContent = 'Cost so far: $' + G.cost.toFixed(4) + ' · ' + G.calls + ' calls';
}
function paintPhase(t) {
  document.getElementById('phaseBanner').textContent = t;
}
function waitPaced(ms) {
  if (UI.speed === 0) return Promise.resolve();
  return new Promise(function (res) { setTimeout(res, ms / UI.speed); });
}
function checkPause() {
  return new Promise(function (res) {
    (function poll() {
      if (!UI.paused) return res();
      setTimeout(poll, 250);
    })();
  });
}

/* ---------------- dawn: deaths, wills, death notes ---------------- */
function askWill(gs, p) {
  var sys = 'Answer ONLY as JSON: {"will": "<thy will, a few lines>"} Evil roles may write FALSE wills.';
  var usr = baseDossier(gs, p) + '\nNight ' + gs.day + '. Write (or update) thy will.';
  return orCall(p.model, sys, usr, 20000).then(function (o) {
    var w = (o && typeof o.will === 'string' && o.will.length > 3)
      ? String(o.will).slice(0, 500)
      : standIn(null, gs, p, null, 'will').will;
    // Forger rewrite: if a Forger targeted this corpse, their fiction wins
    p.will = p.forgedWill || w;
    p.forgedWill = null;
    return p.will;
  });
}
function announceDeaths(gs, deaths) {
  deaths.forEach(function (d) {
    if (d.how === '__revived__') {
      updateSummary(gs, d.p.name + ' rose from the grave.');
      say('<div class="day-h">A miracle at dawn</div>' + esc(d.p.name) +
        ' gasps back to life! The Retributionist’s work, unless the Devil did it.',
        '');
      paintScene('day', d.p.name + ' lives again!', d.p.seat, -1);
      return;
    }
    var p = d.p;
    if (p.cleaned) {
      say('<div class="day-h">Dawn — a body is found</div><span class="death">' +
        esc(p.name) + ' ' + esc(d.how) + '.</span> ' +
        'The body was washed clean — neither face nor papers remain.', '');
      updateSummary(gs, p.name + ' died and was cleaned.');
      return;
    }
    say('<div class="day-h">Dawn — a body is found</div><span class="death">' +
      esc(p.name) + ' ' + esc(d.how) + '.</span> ' +
      'They were <b>' + esc(p.role) + '</b> (' + esc(p.faction) + ').' +
      (p.deathNote ? '<div class="will">Beside the body, a note: “' + esc(p.deathNote) + '”</div>' : '') +
      (p.will ? '<div class="will">Last will of ' + esc(p.name) + ': ' + esc(p.forgedWill || p.will) + '</div>' : ''),
      '');
    updateSummary(gs, p.name + ' (' + p.role + ') died: ' + d.how + '.');
    if (!G.turningPoint && (p.role === 'Jailor' || p.faction !== 'town')) {
      G.turningPoint = 'The turning point may have been ' + p.name + '’s death (' +
        p.role + ') on night ' + gs.day + '.';
    }
  });
}

/* ---------------- the main loop ---------------- */
function collectNights(gs) {
  var actors = living(gs).filter(function (p) { return NIGHT_ACTION[p.role]; });
  if (gs.size >= 30) {
    // Bedlam: parallel requests, summarized context
    return Promise.all(actors.map(function (p) {
      return askNight(gs, p, legalNightTargets(gs, p)).then(function (t) { return { seat: p.seat, target: t }; });
    }));
  }
  var out = [];
  var chain = Promise.resolve();
  actors.forEach(function (p) {
    chain = chain.then(function () {
      return askNight(gs, p, legalNightTargets(gs, p)).then(function (t) {
        out.push({ seat: p.seat, target: t });
      });
    });
  });
  return chain.then(function () { return out; });
}

function runGame() {
  var gs = G;
  paintRoster(false);
  paintCost();
  function cycle() {
    if (gs.over) return Promise.resolve();
    gs.day += 1;
    gs.phase = 'night';
    paintPhase('Night ' + gs.day + ' — the town sleeps. Someone doesn’t.');
    paintScene('night', 'Night ' + gs.day + ' — hush. The god-view seeth who stirreth.', -1, -1);
    say('<div class="day-h">Night ' + gs.day + '</div>The town sleeps. Only the wicked (and the watchful) stir.', '');
    return checkPause()
      .then(function () { return collectNights(gs); })
      .then(function (pairs) {
        var choices = {};
        pairs.forEach(function (pr) { choices[pr.seat] = pr.target; });
        // wills update at night (a few seats per night to bound cost)
        var willWriters = living(gs).filter(function (p, idx) { return (idx + gs.day) % 3 === 0; });
        var wc = Promise.resolve();
        willWriters.forEach(function (p) {
          wc = wc.then(function () { return askWill(gs, p); });
        });
        return wc.then(function () {
          var deaths = resolveNight(gs, choices);
          var noteLeft = learningsNight(gs, choices);
          if (noteLeft) {
            deaths.forEach(function (d) {
              if (d.how !== '__revived__' && !d.p.cleaned && !d.p.deathNote) d.p.deathNote = noteLeft;
            });
          }
          announceDeaths(gs, deaths);
          paintScene('day', 'Dawn breaks over Salem.', -1, -1);
          paintRoster(false);
          var w = checkWinner(gs);
          if (w) return endGame(w);
          return dayPhase(gs).then(function () {
            var w2 = checkWinner(gs);
            if (w2) return endGame(w2);
            if (gs.day >= gs.maxCycles) {
              var w3 = checkWinner(gs) || 'Town';
              return endGame(w3);
            }
            gs.summary = 'Day ' + gs.day + ' done. ' + living(gs).length + ' alive. ' + gs.summary;
            return cycle();
          });
        });
      });
  }
  return cycle();
}

function dayPhase(gs) {
  gs.phase = 'day';
  paintPhase('Day ' + gs.day + ' — talk by the fire.');
  paintScene('day', 'Day ' + gs.day + ' — the town gathers at the campfire.', -1, -1);
  say('<div class="day-h">Day ' + gs.day + ' — discussion</div>', '');
  var speakers = living(gs).slice();
  var accVotes = {};
  function next(i) {
    if (i >= speakers.length) return Promise.resolve();
    var p = speakers[i];
    return checkPause()
      .then(function () { return askSpeech(gs, p); })
      .then(function (s) {
        paintScene('day', 'Day ' + gs.day + ' — ' + p.name + ' speaks.', p.seat, -1);
        say('<b>' + esc(p.name) + '</b> <small>(' + esc(modelBadge(p.model)) + ')</small>: ' +
          esc(s.text), '');
        if (s.thought) say('<span class="thought">' + esc(p.name) + ' thinks: ' + esc(s.thought) + '</span>', 'thought');
        if (typeof s.accuse === 'number' && s.accuse >= 0 && gs.players[s.accuse] && gs.players[s.accuse].alive) {
          accVotes[s.accuse] = (accVotes[s.accuse] || 0) + 1;
        }
        updateSummary(gs, p.name + ' said: ' + s.text);
        paintRoster(false);
        return waitPaced(500).then(function () { return next(i + 1); });
      });
  }
  return next(0).then(function () { return trialPhase(gs, accVotes); });
}

function trialPhase(gs, accVotes) {
  gs.phase = 'trial';
  var accusedSeat = -1, best = 0;
  Object.keys(accVotes).forEach(function (k) {
    if (accVotes[k] > best) { best = accVotes[k]; accusedSeat = +k; }
  });
  if (accusedSeat < 0 || !gs.players[accusedSeat].alive) {
    say('No soul is accused. The day guttereth out.', '');
    updateSummary(gs, 'No trial.');
    return Promise.resolve();
  }
  var accused = gs.players[accusedSeat];
  paintPhase('Trial — ' + accused.name + ' stands in the dock.');
  paintScene('court', accused.name + ' stands accused in the dock.', -1, accusedSeat);
  say('<div class="day-h">Accusation</div>' + esc(accused.name) +
    ' is dragged to the dock on ' + best + ' finger(s) pointed.', '');
  return checkPause()
    .then(function () { return askDefense(gs, accused); })
    .then(function (defense) {
      say('<b>' + esc(accused.name) + '</b> pleads: ' + esc(defense), '');
      paintScene('court', 'The town votes: guilty or innocent?', -1, accusedSeat);
      var voters = living(gs).filter(function (p) { return p.seat !== accusedSeat; });
      var guilty = 0, innocent = 0;
      function nextV(i) {
        if (i >= voters.length) return Promise.resolve();
        return askVote(gs, voters[i], accused).then(function (v) {
          if (v === 'guilty') guilty++; else innocent++;
          return waitPaced(120).then(function () { return nextV(i + 1); });
        });
      }
      var useParallel = gs.size >= 30;
      var votePromise = useParallel
        ? Promise.all(voters.map(function (v) { return askVote(gs, v, accused); }))
          .then(function (vs) {
            vs.forEach(function (v) { if (v === 'guilty') guilty++; else innocent++; });
          })
        : nextV(0);
      return votePromise.then(function () {
        say('The count: <b>' + guilty + ' guilty</b>, <b>' + innocent + '</b> innocent.', '');
        if (guilty > innocent) {
          accused.alive = false;
          say('<span class="verdict-g">GUILTY. ' + esc(accused.name) +
            ' hangs at high noon.</span> They were <b>' + esc(accused.role) + '</b> (' +
            esc(accused.faction) + ').' +
            (accused.will ? '<div class="will">Last will: ' + esc(accused.will) + '</div>' : ''), '');
          updateSummary(gs, accused.name + ' (' + accused.role + ') was lynched.');
          if (accused.role === 'Jester') {
            gs.jesterWin = accused.name;
            say('From the rope, ' + esc(accused.name) + ' grins. The Jester hath won!', '');
          }
          if (accused.role === 'Executioner' || (function () {
            return gs.players.some(function (x) {
              return x.role === 'Executioner' && x.execTarget === accusedSeat && x.alive;
            });
          })()) {
            var ex = gs.players.filter(function (x) { return x.role === 'Executioner' && x.alive; })[0];
            if (ex) {
              gs.execWin = ex.name;
              say(ex.name + ' wipes a tear of joy. The Executioner’s hunger is sated.', '');
            }
          }
          if (!G.turningPoint) {
            G.turningPoint = 'The hanging of ' + accused.name + ' (' + accused.role +
              ') on day ' + gs.day + ' broke the town open.';
          }
        } else {
          say('<span class="verdict-i">INNOCENT. ' + esc(accused.name) +
            ' walks free (this time).</span>', '');
          updateSummary(gs, accused.name + ' was acquitted.');
        }
        paintRoster(false);
        return waitPaced(600);
      });
    });
}

/* ---------------- leaderboard + recap ---------------- */
function loadBoard() {
  try { return JSON.parse(localStorage.getItem('st_board') || '{}'); }
  catch (e) { return {}; }
}
function saveBoard(b) {
  try { localStorage.setItem('st_board', JSON.stringify(b)); } catch (e) { /* private mode */ }
}
function endGame(winner) {
  G.over = true;
  G.winner = winner;
  paintPhase('The court is adjourned — ' + winner + ' takes Salem.');
  paintScene('day', 'The court is adjourned.', -1, -1);
  say('<div class="day-h">Verdict of the town</div><b>' + esc(winner) + '</b> takes Salem. ' +
    'Cost of the proceedings: $' + G.cost.toFixed(4) + ' across ' + G.calls + ' calls.', '');
  // leaderboard: wins, evil wins, survival
  var board = loadBoard();
  G.players.forEach(function (p) {
    var m = p.model || 'scripted stand-ins';
    board[m] = board[m] || { games: 0, wins: 0, evilWins: 0, survived: 0 };
    board[m].games += 1;
    var evilSide = (p.faction === 'mafia' || p.faction === 'coven' ||
      p.role === 'Serial Killer' || p.role === 'Arsonist');
    var won = (winner === 'Town' && !evilSide && p.faction !== 'neutral') ||
      (winner !== 'Town' && ((winner === 'Mafia' && p.faction === 'mafia') ||
        (winner === 'Coven' && p.faction === 'coven') ||
        (winner === p.role)));
    if (won) board[m].wins += 1;
    if (won && evilSide) board[m].evilWins += 1;
    if (p.alive) board[m].survived += 1;
  });
  saveBoard(board);
  // recap screen
  document.getElementById('stage').classList.add('hidden');
  document.getElementById('recap').classList.remove('hidden');
  document.getElementById('winnerLine').textContent =
    winner + ' takes Salem.' + (G.jesterWin ? ' (' + G.jesterWin + ' the Jester laughed last.)' : '');
  document.getElementById('turningPoint').textContent =
    G.turningPoint || 'No single moment decided it — suspicion did the slow work.';
  var rev = document.getElementById('reveal');
  rev.innerHTML = '';
  G.players.forEach(function (p) {
    var d = document.createElement('div');
    d.className = 'card-seat' + (p.alive ? '' : ' dead');
    d.innerHTML = '<div class="nm">' + esc(p.name) + ' <span class="badge">' +
      esc(modelBadge(p.model)) + '</span></div><div class="rl">' + esc(p.role) +
      ' · ' + esc(p.faction) + (p.alive ? ' · survived' : '') + '</div>' +
      (p.will ? '<div class="wl">will: ' + esc(p.will) + '</div>' : '');
    rev.appendChild(d);
  });
  var lb = document.getElementById('leaderboard');
  var rows = Object.keys(board).sort(function (a, b) { return board[b].wins - board[a].wins; });
  lb.innerHTML = '<table><tr><th>Model</th><th>Wins</th><th>Evil wins</th><th>Survived</th></tr>' +
    rows.map(function (m) {
      return '<tr><td>' + esc(m) + '</td><td>' + board[m].wins + '/' + board[m].games +
        '</td><td>' + board[m].evilWins + '</td><td>' + board[m].survived + '</td></tr>';
    }).join('') + '</table>';
  paintRoster(true);
}

/* ---------------- setup wiring ---------------- */
function currentCast() {
  var preset = document.getElementById('castPreset').value;
  var claudeOnly = document.getElementById('claudeOnly').checked;
  if (claudeOnly) return MODEL_CONFIG.CLAUDE_ONLY.slice();
  return MODEL_CONFIG[preset].slice();
}
document.getElementById('estimateBtn').addEventListener('click', function () {
  var size = +document.getElementById('tableSize').value;
  var cast = currentCast();
  fetchLivePrices().then(function () {
    var e = estimateCost(size, cast);
    document.getElementById('estimate').textContent =
      'The clerk reckons ~' + e.calls + ' calls and about $' + e.total.toFixed(2) +
      ' for this table (' + cast.length + ' models, ' +
      (LIVE_PRICES ? 'live prices' : 'printed tariffs, the live board being unreachable') + '). ' +
      'Hearken: it is an estimate, not a promise.';
  });
});
document.getElementById('startBtn').addEventListener('click', function () {
  var key = document.getElementById('apiKey').value.trim();
  if (key) sessionStorage.setItem('st_key', key);
  else sessionStorage.removeItem('st_key');
  var size = +document.getElementById('tableSize').value;
  var cast = currentCast();
  var seed = +document.getElementById('seed').value || 1692;
  var maxBudget = parseFloat(document.getElementById('maxBudget').value) || 1.0;
  var est = estimateCost(size, cast);
  if (size >= 30 && est.total > maxBudget &&
      !(document.getElementById('claudeOnly').checked || document.getElementById('castPreset').value === 'chaos')) {
    document.getElementById('estimate').textContent =
      'Hold, good soul! Bedlam with a dear cast would cost about $' + est.total.toFixed(2) +
      ', beyond thy cap of $' + maxBudget.toFixed(2) + '. Take the Chaos cast, raise thy cap, ' +
      'or play a smaller table. The court refuses to beggar thee.';
    return;
  }
  UI.useKey = !!key;
  G = newGame(size, cast, seed);
  G.maxBudget = maxBudget;
  document.getElementById('setup').classList.add('hidden');
  document.getElementById('recap').classList.add('hidden');
  document.getElementById('stage').classList.remove('hidden');
  document.getElementById('courtLog').innerHTML = '';
  say('<div class="day-h">The court convenes</div>' + size + ' souls gather. ' +
    (key ? 'The models take their seats.' : 'No key was given — scripted stand-ins play every seat, free of charge.') +
    ' Seed ' + seed + '. God save the town.', '');
  fetchLivePrices().then(function () { paintCost(); });
  runGame();
});
document.getElementById('againBtn').addEventListener('click', function () {
  document.getElementById('recap').classList.add('hidden');
  document.getElementById('setup').classList.remove('hidden');
  window.scrollTo(0, 0);
});
document.getElementById('pauseBtn').addEventListener('click', function (e) {
  UI.paused = !UI.paused;
  e.target.textContent = UI.paused ? 'Resume' : 'Pause';
});
Array.prototype.forEach.call(document.querySelectorAll('.speeds button'), function (b) {
  b.addEventListener('click', function () {
    UI.speed = parseFloat(b.getAttribute('data-speed'));
    Array.prototype.forEach.call(document.querySelectorAll('.speeds button'), function (x) {
      x.classList.remove('on');
    });
    b.classList.add('on');
  });
});
document.getElementById('godThoughts').addEventListener('change', function (e) {
  document.body.classList.toggle('show-thoughts', e.target.checked);
});
document.getElementById('godMafia').addEventListener('change', function (e) {
  document.body.classList.toggle('show-mafia', e.target.checked);
});
document.getElementById('godDead').addEventListener('change', function (e) {
  document.body.classList.toggle('show-dead', e.target.checked);
});
