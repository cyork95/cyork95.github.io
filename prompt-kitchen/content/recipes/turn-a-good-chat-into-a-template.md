---
title: "Turn a Good Chat Into a Template"
category: "Prompt Engineering"
difficulty: "sous-chef"
tags: ["prompt engineering", "templates", "reuse", "workflow"]
teaser: "That long chat that finally worked holds a reusable prompt buried in it. Extract it — variables marked, dead turns removed, tested before you trust it."
bestFor: "Anyone who has rebuilt the same successful conversation from scratch more than once"
whenToUse: "Right after a session produces a result you know you will want again — a report format, an analysis, a draft that landed"
featured: false
---

Your best prompts rarely start as prompts. They start as forty minutes of back-and-forth — a correction here, a "no, shorter, and use the table" there — until the output is suddenly right. Next month you need it again, and none of that hard-won shaping is written down anywhere except a chat you half-remember. This recipe mines that conversation for the template it was hiding. It is the pantry method (Lesson 3) applied to conversations instead of context blocks.

## The Recipe

Run this in the session that worked, while the full history is still in context — or paste the transcript into a fresh one:

```
Turn this conversation into a reusable prompt template I can run in a fresh chat.

Work in this order:

1. Find the turns that mattered. List the instructions, corrections, and pieces of context from this conversation that actually changed the output — quoting me where I corrected you. Leave out greetings, dead ends, and anything I later overruled. If a correction and the instruction it replaced both appear, the correction wins.

2. Build the template. Write one self-contained prompt that combines what survived step 1, in a working order: role or framing if one mattered, the context to supply, the task, the format, and the quality checks. Replace everything that was specific to this one run with a clearly marked variable, like [SUBJECT], [SOURCE MATERIAL], or [AUDIENCE] — and list each variable with a one-line note on what to put there.

3. Add the guardrails I taught you the hard way. Every "no, not like that" from this conversation becomes an explicit do-not line in the template. Do not soften them.

4. Test it against this run. Walk the template through what happened here: would it, used cold, have produced this result without the corrections? Name any place where it would not — that is a missing instruction, so add it and say what you added.

Show me the finished template in a single copyable block, then the variable list, then the step-4 gaps you fixed. Nothing else.
```

## Example — The monthly review that took eleven tries, once

A monthly business review took eleven exchanges the first time: the format was wrong, then the tone, then it summarised instead of judging, then the table columns were renamed twice. The extraction found four turns that mattered — the judging instruction, the final column set, one "never round a miss into a near-miss" correction, and the source data layout. The template that came out runs the same review cold in one prompt, with [MONTH], [FIGURES], and [LAST MONTH'S COMMITMENTS] as its only variables. The step-4 test caught one real gap: the original chat had supplied the commitments by accident, three messages in — the template now asks for them by name.

## Tips for better results

- Extract while the session is still open. The transcript is the evidence; a week later you will remember the result fondly and the corrections not at all.
- Test the template cold before you rely on it — run it once in a fresh chat on an old case where you already know the good answer. A template that cannot reproduce its own origin story is a summary, not a template.
- Save the template where your context blocks live. A template in a downloads folder is a handoff note nobody receives; in the pantry, it gets used.
- Re-extract after a template fails twice. Do not patch it turn by turn in a live run — that is how the forty-minute chat grows back. Fix the run, then re-extract.

## 🔁 Leftover Remixes

**🌶️ Spicy:** *"Now be unkind to your own template: run it mentally on a case unlike this one — different subject, messier source material. Where does it break first, and what one line would harden it?"*

**🧊 Mild:** Variables only: *"Read this conversation and list only what would change between runs — the variables — each with what I should paste there next time."*

**💰 Budget:** Skip the analysis, keep the artefact: *"Write the single prompt that would have produced this final result in one shot. Mark the variables. No explanation."*
