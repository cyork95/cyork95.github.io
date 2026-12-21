<!-- Data Fun — how to add a chart. Notes for Cody (and Butler).
     The gallery's ADD-CHART HTML comment in index.html is still the gallery-only flow;
     this note covers charts WITH a detail pack. Nothing here runs; it is documentation. -->

# Adding a chart to Data Fun

## Gallery-only card (no detail page)

Follow the `ADD-CHART` template comment at the top of the gallery in `index.html`:
drop the PNG in `data-fun/charts/`, paste one `.df-card` article above the
`</div>` that closes `#df-gallery`, fill every field. Done — detail pages never
break this flow because they are separate folders the gallery does not depend on.

## Chart with a detail pack (drilldown JSON + copy)

A details pack is a `<slug>.json` (drilldown numbers, self-describing via its
`basis` field) plus a `<slug>.md` (sections: question, dataset, method, findings,
limits/caveats, full credit block). Slugs map to gallery PNGs 01–10 in order;
a new chart becomes 11, 12, ... — newest card still goes first in the gallery.

To publish:

1. Put the pack files next to the other packs (Butler holds the canonicals).
2. Add a row to `ORDER` in the page generator and write a `CONFIGS['<slug>']`
   drilldown script using the shared helpers in `df-detail.js`
   (`DFD.barV`, `DFD.barH`, `DFD.line`, `DFD.scatter`, `DFD.panel`,
   `DFD.select`, `DFD.reset`). Every drilldown needs: a visible selected state,
   a reset affordance, and a `<select>`-based equivalent for keyboard users.
3. Run the generator to emit `data-fun/<slug>/index.html` (copy rendered
   verbatim from the `.md`) and copy the JSON to `data-fun/<slug>/data.json`
   byte-for-byte — never retype numbers.
4. In `index.html`, link the new card's title and add the
   "Explore the data →" line, mirroring the existing cards.
5. Verify: page loads, drilldown clicks work, credits match the pack, zero
   external requests (all JS/CSS/data are same-site; no CDN, no libraries).

House rules that always apply: Cody's first name only in copy; numbers and
credit blocks exactly as supplied; PNG poster stays as the no-JS fallback.
