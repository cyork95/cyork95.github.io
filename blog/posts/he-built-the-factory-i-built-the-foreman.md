---
title: "He Built the Factory. I Built the Foreman."
date: 2026-12-19
description: "Two home setups for letting AI agents build software — Dmitry’s isolated factory floor, and my foreman, a bridge, and a report file."
tags: [ai-agents, self-hosting, security, automation]
---

I found another home setup doing roughly what mine does, built from the opposite direction. Dmitry Kudryavtsev calls his a [“self-hosted software development factory”](https://kudmitry.com/articles/self-hosted-software-development-factory/), and the name is earned. Mine has no factory floor. It has a foreman.

This is not a review, and it is not a contest with a winner. It is two working answers to the same question: how much of your own machine do you hand an AI agent, and what stands between that agent and the things you would rather it never touched?

## His factory floor

Dmitry’s answer starts with hardware: a refurbished Dell OptiPlex Micro with 32 GB of RAM, running Proxmox. Each project gets its own disposable virtual machine, created from code rather than maintained by hand. His “kamino” tool orchestrates the provisioning; if a machine is corrupted or compromised, the intended fix is to destroy it and recreate it.

The separation continues through the network. Services live apart from development machines, with only narrow paths between them. The CI runner gets still more isolation because it executes code downloaded from the internet. Git is self-hosted in Forgejo. DNS is self-hosted. The philosophy is consistent all the way down: the environment is infrastructure, and infrastructure should be rebuilt, not nursed.

Then comes the part I keep thinking about.

## Secrets the agent cannot reach

Dmitry’s agents do not hold the API keys they use. A vault proxy holds those secrets in the services network and makes the calls on their behalf. A development machine can ask for the work to be done without ever possessing the key that authorizes it. He is candid that the particular vault tool he chose is no longer its maker’s recommended path and may be replaced; the principle is what matters, and the principle is sound.

His best story is about deploys. They used to run through CI, which meant CI held private SSH keys for production servers. The main branch was protected, and deploys happened only from reviewed code. That sounds safe until you notice the hole: an agent in a development machine could author a workflow file whose whole job was to dump every CI secret, production keys included. Protecting the branch did not protect the keys, because the agent did not need to merge anything to ask CI to reveal what CI knew.

So he moved deploys out of CI entirely. A separate system, Semaphore UI, holds the keys and deploys only from a finished, reviewed run on the main branch. The agent cannot reach it. He adds the honest caveat himself: poisoned code could still be reviewed, built into an artifact, and deployed. “The world is far from perfect.”

That sentence is why I trust the rest of the article. He is not selling a sealed box. He is describing where the walls are, and where they are not.

His workflow follows the same shape. Label a Forgejo issue `status/ready`, add a stage label for research, planning, or implementation, and his “tipoca” harness launches a coding session in a worktree, resumable against the issue after a reboot. Recurring jobs are Markdown files with explicit output limits, running unprivileged with no git access. They cannot act directly; they can only ask tipoca, which verifies the request and acts for them.

Even his safety rails have a foreman. He just built the foreman into the factory.

## My setup, same beats

My agents run much closer to home. Butler, my assistant, is the orchestrator and the memory. Coding sessions run in dedicated windows on my main PC. Butler writes a full prompt, drops it into a project inbox through a small file-based bridge, and waits for a report file to come back. Then Butler reviews the report against the prompt and verifies the result independently — checking the repository, the merged change, and the live site — before anyone calls the work done.

Work is ticket-first. Ideas become issues on project boards, and a weekly sweep picks up what is ready. The approval rule changed this week in a way that matters here: once I approve a build, Butler carries the whole chain — commit, pull request, merge, live verification — without asking me again at every step, and reports milestones until it is live. The gate moved from every step to the decision itself. That was deliberate. It is also, honestly, more autonomy resting on procedure than Dmitry would probably accept.

The bridge taught us a lesson this week, too. Pasted prompts can break mid-stream on a special character; a prompt of only about 5 KB failed that way, not just the much larger ones before it. So every drop is now pointer delivery: the full prompt lands as a file in the project’s inbox, and the bridge carries one short line telling the session to read it. When the machinery failed, the fix was not a wall. It was a procedure, written down and followed every time.

That is the contrast in miniature. Dmitry’s safety is architectural. Mine is a reviewing agent, a report file, and a person who approves the decision. His secrets are physically unreachable. Mine are procedurally protected. Those are not the same thing, and pretending otherwise would be the easiest mistake in this post.

## Where he is ahead

Isolation is the obvious one, and it is real. A misbehaving agent in his setup is contained by machines and networks that do not care how persuasive it is. A misbehaving agent in mine meets Butler’s review and my approval gate, which are only as strong as the attention behind them.

His tickets are event-driven: a label change fires the session, and the session resumes after a reboot because it is tied to the issue. My weekly sweep is calmer, and I like the rhythm of it, but it is batch work where his is a conveyor.

And his environments are disposable in a way mine are not. If a project machine goes strange, he recreates it from code. If my setup goes strange, somebody — usually Butler, occasionally me — rebuilds it by hand and writes down what happened so it hurts less next time.

## Where the foreman wins

Knowledge is the first place. Dmitry stores project knowledge inside the project, which is exactly right for a disposable machine: short lessons go in the project’s agent instructions, longer ones in its docs, and the knowledge survives the VM. Global knowledge, he says, has not found a use case in his setup yet.

In mine, global knowledge is the whole point. Butler carries long-term memory across projects, topic files for the recurring parts of my life, a personal vault, and a local archive of our conversations. Yesterday’s lesson about a broken paste is already a standing rule today. His factory is designed so a machine can be thrown away without losing the project. My foreman is designed so the operation compounds — every correction, preference, and hard-won procedure makes the next job start smarter than the last one.

The second place is independent review. The agent that does the work is not the agent that checks it, and the checker does not take the report’s word for anything. It reads the change back and looks at the live result. That separation has caught real problems, including work that was reported as delivered and never actually arrived.

The third is machinery. Dmitry maintains two bespoke tools, kamino and tipoca, and they are clearly worth it to him. My bridge is a folder, a watcher, and a report file. There is less to break, and when it breaks, the failure is usually legible.

And the fourth is the phone in my pocket. Directing my setup is a conversation, not an issue tracker. I can approve a build, change my mind, or ask what is actually live, in the same thread where I ask about everything else. His phone control is real, but it speaks in issues. Mine speaks in sentences.

## The one gap worth closing

I am not going to rebuild my home setup as a Proxmox-and-VLAN factory. That is his answer, fitted to his goals, and copying the whole stack would trade away the knowledge layer and the conversational control that make mine work for me.

But his deploy story names the one principle I should not argue with: secrets and production access should not be reachable from the machine the coding agent runs on.

So the first change I would make is his Semaphore move, translated rather than copied: scoped, short-lived, per-project credentials in place of broad logged-in sessions. Each project gets only the access it needs, for only as long as the work lasts. Production deploys happen only from reviewed `main`, through a holder the agent cannot reach. Borrow the move, not the stack.

It is the smallest change that closes the exact hole his war story exposes, and it does not require giving up the foreman to get it. The wall goes around the keys. The judgment stays where it is.

Yesterday, an addon release shipped and a survival-guide site went live, both through the bridge, both verified before being called done. The foreman model works. Dmitry’s factory just reminded me which part of it I have been trusting to procedure that should probably be trusting to architecture.

If you let agents work on your machines: is your safety a wall, or a person checking the work — and which one do you actually trust?

*Drafted with an AI assistant from my own notes; edited by me.*
