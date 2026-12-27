---
title: Ship Day Was the Easy Part
date: 2026-12-26
description: Dossier 4.0.0 worked. Dossier 4.1.0 “Beautify” is the release I would hand to a stranger — and the distance between those two things is a whole second job called polish.
tags: [conquered, wow, dossier, addons, shipping]
---

On December 16, I shipped Dossier 4.0.0, and it worked. Two days later I shipped 4.1.0, and it was *finished*. Those are not the same achievement, and the difference between them is the subject of this post.

Dossier is my World of Warcraft Forever addon. You type `/dossier`, press **Create Export**, and paste your character into any AI chat — gear, quests, professions, kills, sessions, and a Biography that writes itself as you play. Version 4.0.0 did all of that. It also had an Options page where rows collapsed into each other, sidebar tabs without real icons, and default presets that were supposed to be there on first open and were not. Nothing was broken, exactly. It just was not something I would proudly hand to a stranger.

So the question this release answers is not “can one person ship an addon with an AI in the loop?” 4.0.0 already answered that. The question is what it takes to ship the *polished* one — the release where the rough edges are gone, not just the features present.

## Polish is its own pass

The 4.1.0 list contains almost no new features. Read it as a changelog and it looks small:

- The Options page layout bug is fixed — one cursor had been doing two jobs, and rows were collapsing into each other.
- The sidebar tabs have real icons now, instead of placeholders.
- The three default presets are actually seeded, present the first time anyone opens the addon.
- The signature art is placed: an open book with a quill in the header, and the same motif pressed faint into the Export tab as a watermark.
- The skills export names Comprehension alongside Lockpicking, the way it should have all along.
- Two new slash commands, `/dossier export` and `/dossier auction`, round it out.

That is the whole release. No headline feature. And yet 4.1.0 is the version that matters, because polish is not the leftover time after the features are done. It is a separate pass with its own list, its own build, and its own test — and if you do not schedule it as its own job, it does not happen. 4.0.0 was the proof the machine worked. “Beautify” — that is literally the release's name — was the admission that working was not the bar.

## The loop, honestly

The build loop is unglamorous, and I think that is why it works. I write the direction; my assistant turns it into a full build prompt and drops it into the project through a file-based bridge; a coding session builds it and writes back a report file; the report gets reviewed against the prompt, and the result gets verified independently before anyone calls it done. Dossier has no GitHub repository — it is a local project, and CurseForge is the only place it is released. The loop is prompts in, reports back, checks run.

Ship day itself, December 18, ran the loop at full speed. I processed fresh exports for all eleven of my characters so the new build could see the roster in its new format, and the smallest export made the case for the release better than I could: Mortimer, a level 1 rogue who has done almost nothing, now reports his armor proficiencies and class skills — sections the old version never emitted at all. Same character. New eyes.

Then the part no automation replaces: I tested it in the game myself. Restarted the client, opened the Options page, checked the icons, confirmed the presets, looked at the emblem sitting in the header. “Much better,” I said. “That's a pass — ship it.” The verification suite agreed — 275 of 275 checks green — and only then did it ship: merged, tagged v4.1.0, zipped (491,174 bytes, 93 files, art included), and uploaded to CurseForge by me, that evening. My assistant verified it live on the listing the next day rather than taking the upload's word for it. Seventy-eight downloads at that first check; the project page showed 740 across all versions as of the week it shipped, and the one commenter who showed up got a reply.

## Where the loop broke

It would be a cleaner story if the loop had run clean. It did not, and the failure is instructive: the art arrived late because the builds crowded it out. My assistant had promised two emblems hours earlier, the fix pass ate the day, and I had to stop and remind him the art existed. He owned it without a speech and produced both candidates — the open book with the quill, which I picked, and a leather dossier with a wax seal that looked like it was trying to fly. We may reuse that one. Every project should be so lucky as to have a spare logo with ambitions.

The lesson is not “assistants forget.” It is that a loop optimized for the critical path will quietly starve everything that is merely promised. The art was not on the build list, so the build list won. Now the promises go on the list.

## The leftover, in writing

Here is the part I most want in the record: 4.1.0 shipped with a known flaw. A piece of token text in the Export tab's footer sits hidden behind the buttons — cosmetic, harmless, and wrong. We found it, judged it not worth holding the release, and logged it for the next release, where it is already written down waiting.

I am putting that in the post on purpose. A release process you can trust is not one that claims zero defects; it is one where the defects are named, priced, and scheduled. The alternative — a “looks done” report that papers over the one ugly corner — is how small cosmetic leftovers become the thing nobody can reconstruct six months later. Verification beats a clean story. The leftover is in the log, the log is in this post, and the next release has its first item before it has anything else.

## What the polished version actually costs

So: what does it take for one person, plus an AI build loop, to ship a polished release? Not more code. 4.1.0's code changes were the small part. It takes a second pass treated as real work, a human playtest that no report can substitute for, a verification step that does not take the builder's word, and the discipline to write down the flaw you shipped anyway.

4.0.0 proved I could build it. 4.1.0 is the one I hand to strangers — and a stranger has, in fact, already shown up in the comments.

If you ship things with an AI in the loop: what does your polish pass look like — a real scheduled pass, or whatever time is left when the features are done?

*Drafted with an AI assistant from my own notes; edited by me.*
