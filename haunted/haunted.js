(function () {
  'use strict';

  var entries = [
    {
      id: "stepp-cemetery",
      name: "Stepp Cemetery",
      location: "Martinsville, IN",
      note: "A tiny forest cemetery in Morgan-Monroe State Forest, a short drive from Bloomington, where a Lady in Black is said to keep watch over a child's grave — Indiana's most-told ghost story, and it's practically local.",
      directory: "https://www.hauntedplaces.org/item/stepp-cemetery/"
    },
    {
      id: "hannah-house",
      name: "Hannah House",
      location: "Indianapolis, IN",
      note: "An 1858 mansion wrapped in an Underground Railroad cellar legend historians can't prove — the reported smells, sounds, and figures have never needed the legend's help.",
      directory: "https://www.hauntedplaces.org/item/hannah-house/",
      wiki: "https://en.wikipedia.org/wiki/Hannah%E2%80%93Oehler%E2%80%93Elder_House"
    },
    {
      id: "slippery-noodle-inn",
      name: "Slippery Noodle Inn",
      location: "Indianapolis, IN",
      note: "Pouring since 1850, Indiana's oldest bar — staff and guests report a presence in the basement and the upstairs rooms that the building's long, rough history makes easy to believe in.",
      directory: "https://www.hauntedplaces.org/item/slippery-noodle-inn/",
      wiki: "https://en.wikipedia.org/wiki/Slippery_Noodle_Inn"
    },
    {
      id: "story-inn",
      name: "Story Inn",
      location: "Nashville, IN",
      note: "A former one-room schoolhouse in Brown County, famous for its Blue Lady, who is said to leave the smell of cherry tobacco in the room above the restaurant.",
      directory: "https://www.hauntedplaces.org/item/story-inn/"
    },
    {
      id: "roads-hotel",
      name: "Roads Hotel",
      location: "Atlanta, IN",
      note: "A small 1890s railroad hotel that leans into its reputation — guests report voices, footsteps, and figures in rooms that should be empty.",
      directory: "https://www.hauntedplaces.org/item/roads-hotel/"
    },
    {
      id: "waverly-hills-sanatorium",
      name: "Waverly Hills Sanatorium",
      location: "Louisville, KY",
      note: "A vast tuberculosis hospital where thousands died; its body chute and Room 502 anchor a century of reported shadows and voices.",
      directory: "https://www.hauntedplaces.org/item/waverly-hills-sanatorium/",
      wiki: "https://en.wikipedia.org/wiki/Waverly_Hills_Sanatorium"
    },
    {
      id: "stanley-hotel",
      name: "Stanley Hotel",
      location: "Estes Park, CO",
      note: "The grand hotel that gave Stephen King The Shining after one unsettled night; Room 217 is now the most requested in the house.",
      directory: "https://www.hauntedplaces.org/item/stanley-hotel/",
      wiki: "https://en.wikipedia.org/wiki/Stanley_Hotel"
    },
    {
      id: "eastern-state-penitentiary",
      name: "Eastern State Penitentiary",
      location: "Philadelphia, PA",
      note: "America's most famous prison ruin — solitary wings and long-empty cellblocks with decades of reported voices.",
      directory: "https://www.hauntedplaces.org/item/eastern-state-penitentiary/",
      wiki: "https://en.wikipedia.org/wiki/Eastern_State_Penitentiary"
    },
    {
      id: "myrtles-plantation",
      name: "Myrtles Plantation",
      location: "St. Francisville, LA",
      note: "Built in 1796 and called one of America's most haunted houses; the mirror in the entry hall is said to hold the faces of the dead.",
      directory: "https://www.hauntedplaces.org/item/myrtles-plantation/",
      wiki: "https://en.wikipedia.org/wiki/Myrtles_Plantation"
    },
    {
      id: "winchester-mystery-house",
      name: "Winchester Mystery House",
      location: "San Jose, CA",
      note: "Sarah Winchester's endless building project — stairs to ceilings, doors to nowhere — raised, legend says, to keep ahead of the spirits.",
      directory: "https://www.hauntedplaces.org/item/winchester-mystery-house/",
      wiki: "https://en.wikipedia.org/wiki/Winchester_Mystery_House"
    },
    {
      id: "villisca-axe-murder-house",
      name: "Villisca Axe Murder House",
      location: "Villisca, IA",
      note: "Eight people were murdered in this small house in 1912 and the case was never solved; it stands restored to that night, and visitors can stay over.",
      directory: "https://www.hauntedplaces.org/item/villisca-axe-murder-house/",
      wiki: "https://en.wikipedia.org/wiki/Villisca_axe_murders"
    },
    {
      id: "ohio-state-reformatory",
      name: "Ohio State Reformatory",
      location: "Mansfield, OH",
      note: "The Shawshank prison — a towering, decaying reformatory where the film's hope plays against the real building's darker reputation.",
      directory: "https://www.hauntedplaces.org/item/ohio-state-reformatory/",
      wiki: "https://en.wikipedia.org/wiki/Ohio_State_Reformatory"
    },
    {
      id: "lizzie-borden-house",
      name: "Lizzie Borden House",
      location: "Fall River, MA",
      note: "The house where Andrew and Abby Borden were killed in 1892 — now a bed and breakfast where you can sleep in the room where it happened.",
      directory: "https://www.hauntedplaces.org/item/lizzie-borden-house/",
      wiki: "https://en.wikipedia.org/wiki/Lizzie_Borden_House"
    },
    {
      id: "trans-allegheny-lunatic-asylum",
      name: "Trans-Allegheny Lunatic Asylum",
      location: "Weston, WV",
      note: "A quarter-mile of hand-cut stone asylum, once holding thousands beyond its capacity; tours run day and night through the wards.",
      directory: "https://www.hauntedplaces.org/item/trans-allegheny-lunatic-asylum/",
      wiki: "https://en.wikipedia.org/wiki/Trans-Allegheny_Lunatic_Asylum"
    }
  ];

  var storageKey = 'haunted-status-v1';
  var statuses = {};
  try {
    var saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) statuses = saved;
  } catch (error) {
    // The tracker still works for this session when storage is unavailable.
  }

  var activeFilter = 'all';
  var filters = Array.from(document.querySelectorAll('.haunted__filters button'));
  var template = document.querySelector('#haunted-entry');
  var grid = document.querySelector('#haunted-grid');
  var count = document.querySelector('#haunted-count');
  var empty = document.querySelector('#haunted-empty');

  function isVisited(entry) {
    return statuses[entry.id] === 'visited';
  }

  var cards = entries.map(function (entry) {
    var card = template.content.firstElementChild.cloneNode(true);
    var button = card.querySelector('button');
    card.id = entry.id;
    card.querySelector('h2').textContent = entry.name;
    card.querySelector('.haunted__location').textContent = entry.location;
    card.querySelector('.haunted__note').textContent = entry.note;
    card.querySelector('[data-directory]').href = entry.directory;
    var wiki = card.querySelector('[data-wiki]');
    if (entry.wiki) wiki.href = entry.wiki;
    else wiki.remove();

    button.addEventListener('click', function () {
      statuses[entry.id] = isVisited(entry) ? 'want' : 'visited';
      try {
        localStorage.setItem(storageKey, JSON.stringify(statuses));
      } catch (error) {
        // Keep the current session's status even if it cannot be saved.
      }
      update();
      if (card.hidden) filters.find(function (filter) {
        return filter.dataset.filter === activeFilter;
      }).focus();
    });

    grid.appendChild(card);
    return { entry: entry, card: card, button: button };
  });

  function update() {
    var shown = 0;
    var visited = 0;
    cards.forEach(function (item) {
      var done = isVisited(item.entry);
      var matches = activeFilter === 'all' ||
        (activeFilter === 'indiana' && item.entry.location.endsWith(', IN')) ||
        (activeFilter === (done ? 'visited' : 'want'));
      item.card.hidden = !matches;
      item.button.textContent = done ? 'Visited' : 'Want to visit';
      item.button.setAttribute('aria-label', item.button.textContent + ' — ' + item.entry.name);
      item.button.dataset.status = done ? 'visited' : 'want';
      if (matches) {
        shown++;
        if (done) visited++;
      }
    });

    count.textContent = shown + (shown === 1 ? ' place' : ' places') + ' · ' + visited + ' visited';
    empty.hidden = shown !== 0;
  }

  filters.forEach(function (button) {
    button.addEventListener('click', function () {
      activeFilter = button.dataset.filter;
      filters.forEach(function (filter) {
        filter.setAttribute('aria-pressed', String(filter === button));
      });
      update();
    });
  });

  update();
})();
