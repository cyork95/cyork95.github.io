---
title: "The Day the Doubling Finally Died"
date: 2026-12-22
description: "Four builds of my WoW addon passed every automated check I had — and the Home page was still broken. The bug my tests couldn’t see, and the rule it cost me four rounds to learn."
tags: [wow, dossier, testing]
---

Four builds in a row told me the Home page was fixed. Four builds in a row were wrong.

Dossier’s Home page is the first thing I see when I open my WoW addon — a grid of cards, one per character, with freshness rows underneath showing what’s current and what’s gone stale. Every automated check I had said the page was fine. The data was right, the counts were right, the test harness was green end to end. Then I’d open the window in game and every card title was printed twice, stacked on itself, the second column of cards drawn directly on top of the first.

The bug, when it finally confessed, was embarrassingly small. The layout code computed exactly where the second column should start — and then, in two separate places, dropped that number on the floor. Both columns drew at the first column’s position. The data underneath was perfect the whole time. It’s just that nobody was looking at the drawing.

That’s the part I keep coming back to. A test that only reads the data can never catch “the titles are on top of each other,” because nothing in the data is wrong. I’d built a verification step that verified the thing I could measure instead of the thing I actually cared about, and then I believed it — four times.

Version 5.0.4 fixed both spots, and the selftest learned a new trick: it now counts the titles actually shown on screen, not just the records behind them. This morning’s screenshot was the first honest one — one title per card, a clean grid, and the freshness rows doing their quiet work underneath. Bank quiet at four days. Mining amber at seventeen. First Aid quiet at one.

The rule it cost me four rounds to learn: a check that can’t see the thing it claims to verify isn’t a check of that thing. The harness can pass the numbers. Only opening the window passes the addon.

What’s the check in your work that reports green while the real thing is visibly broken?

*Drafted with an AI assistant from my own notes; edited by me.*
