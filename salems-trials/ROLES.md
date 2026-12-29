# Salem's Trials — Roles, abilities, phase flow, win conditions

Source note (Phase 0): the old `tos-ai-sim/` source could NOT be found in
this repo. Searched the whole tree — no `tos-ai-sim/` folder exists.
The only traces are links: `projects/index.html`, `my-sites/index.html`,
`links/index.html`, `js/main.js`, `js/site-chrome.js`, and `sitemap.xml`.
`README.md` confirms why: neighbouring project sites on this domain
(`tos-ai-sim`, `wow-anniversary-tracker`, `lorerim5-journal`,
`wow-forever-command-center`) live in their own repos and are not part
of this one. Per the brief, this file therefore builds the role set
from classic Town of Salem roles instead — openly declared here, no
silent hybrid. If the old repo resurfaces, diff it against this file.

## Factions

Town (good, uninformed majority). Mafia (evil, informed minority with
night faction chat + faction kill). Coven (evil, Bedlam only, informed
minority with night faction chat). Neutrals (own goals, listed per role).

## Town roles

- Jailor — each night, jail one living player: they are roleblocked and
  protected, and the Jailor may execute them (one Schuld-free execution
  per game is classic; here: may execute, irreversibly). Dies with guilt
  if the prisoner was Town? No — simplified: no guilt, but the town
  will judge thee at trial.
- Doctor — each night, heal one living player (may self-heal once per
  game). A healed player survives the first attack against them that night.
- Bodyguard — each night, guard one player: dies in their place if they
  are attacked; kills one attacker with them.
- Sheriff — each night, interrogate one player: learns
  "suspicious" (Mafia/Coven/SK/Arsonist/Witch) or "not suspicious".
- Investigator — each night, inspect one player: learns their exact role
  group hint (Town-protective / Town-killing / Mafia / Coven / Neutral).
- Lookout — each night, watch one player: learns who visited them.
- Veteran — thrice per game may go on alert at night: kills all visitors,
  immune that night.
- Vigilante — has two bullets: may shoot one player per night while
  bullets remain. Suicide-remorse rule OFF (simplified, no guilt death).
- Escort — each night, distract (roleblock) one living player.
- Medium — each night, seance: dead chat is visible to the Medium at all
  times; the Medium's living words carry to the dead.
- Retributionist — once per game, raise one dead Town member back to life
  (used at night, resolves at dawn).
- Mayor — once per game, reveal at day: votes count triple thereafter.
- Citizen — no night action. Their weapon is the vote and the voice.

## Mafia roles (know each other, share faction chat, one faction kill)

Night kill duty falls to the Mafioso if alive, else the Godfather, else
any remaining Mafia in seat order. Deception roles also act.

- Godfather — immune to night attacks. Orders the kill when no Mafioso
  lives. Appears "not suspicious" to the Sheriff.
- Mafioso — carries out the faction kill while alive.
- Framer — each night, frame one player: they appear "suspicious" and as
  Mafia to the Investigator that night.
- Forger — each night, may rewrite one player's will if that player dies
  that night (forged will is revealed at dawn).
- Consigliere — each night, learns one player's exact role.
- Disguiser — twice per game, disguise as a dead player for the next day
  (shown role hint flips for Investigator/Sheriff that night and day).
- Janitor — twice per game, clean a night-kill victim: role and will are
  hidden (revealed as "cleaned").

## Neutral roles

- Serial Killer — each night, stab one player. Immune at night.
  Wins by being the last living soul (or sole survivor with Town consent
  of the engine: SK alive + no other evil + Town dead = SK wins).
- Arsonist — each night, douse one player or ignite all doused players.
  Immune. Wins by being the last living soul.
- Jester — wins by being voted guilty at trial (lynched). Loses otherwise,
  even if dead any other way. Haunts? No killing haunt (simplified).
- Executioner — assigned a secret Town target at game start. Wins by
  getting that target lynched during the day. Becomes a Jester-like
  survivor-hunter if the target dies at night (simplified: becomes Jester).
- Survivor — wins by surviving to any game end. Has three self-protect vests.
- Witch — each night, controls one player: forces their night action onto
  a second target of the Witch's choosing. Wins by surviving to an evil
  (Mafia/Coven) victory.

## Coven roles (Bedlam 30 only)

- Coven Leader — each night, controls one player's action (as Witch) and
  the Coven shares one faction kill, taken by the lowest-numbered living
  Coven member unless the Leader withholds it.
- Hex Master — each night, hexes one player; when all living non-Coven
  are hexed, a final rite kills them all at once.
- Necromancer — each night, reuses one dead player's night action with a
  new target (ghoul-work, limited to Town/Mafia abilities).
- Potion Master — thrice each of heal / reveal (sees exact role) / kill,
  one potion per night.
- Medusa — once the Coven has three kills, her gaze turns the next
  visitor-look to stone (simplified: her night kill hides role + will).

## Phase flow (the engine owns this)

1. Night — AI submits one legal night choice each (from the engine's
   target list). Coven/Mafia chat runs first, then actions resolve in
   fixed order (below). Wills update at night. Deaths + death notes
   revealed at dawn.
2. Day discussion — each living seat speaks once, in seat order.
3. Accusation — the engine polls for nominees; the most-accused living
   player stands trial (ties: lowest seat number; none: day ends).
4. Trial — the accused gives a defense, then every living non-accused
   seat votes guilty / innocent / abstain.
5. Verdict — guilty majority (strictly more guilty than innocent,
   abstentions ignored) hangs the accused at high noon. Otherwise acquitted.
6. Repeat from Night until a win condition fires. Maximum 12 full cycles;
   then the engine declares the plurality faction winner (anti-stall rule).

Night-action resolution order (fixed, deterministic):
jail → witch/control → roleblock (Escort) → protection (Doctor/Bodyguard/
Survivor vest/Veteran alert immunity) → kills (Vigilante / SK / Arsonist /
Mafia / Coven / Jailor execution / Veteran counter-kills) → frames/forges/
cleans → investigations (Sheriff/Investigator/Lookout/Consigliere/Hex).

## Win conditions (checked after every death and every trial)

- Town wins when all Mafia, Coven, Serial Killer, and Arsonist are dead
  (Jester/Executioner/Survivor/Witch may also be alive — they do not block
  Town; Witch only wins THROUGH evil, never blocks Town alone... if only
  Town + Witch remain, Town wins and the Witch loses).
- Mafia wins when living Mafia >= all other living players combined
  (parity), with no Coven/SK/Arsonist alive who could still stop them.
- Coven wins the same parity check in Bedlam games.
- Serial Killer / Arsonist win by being the last living player (or all
  that remains with only blocked neutrals beside them).
- Jester wins instantly when lynched (game continues for the rest).
- Executioner wins instantly when their target is lynched (then leaves
  town; game continues).
- Survivor / Witch win if alive at whatever team victory fires.

## Game sizes (classic scaling: extra seats = Random Town / Random Mafia /
Neutral slots drawn from the lists above)

- 7 players: Jailor, Doctor, Sheriff, Vigilante (Town 4) + Godfather,
  Mafioso (Mafia 2) + Jester (Neutral 1).
- 9 players: 7-town core + Escort, Medium (Town 6) + Godfather, Mafioso
  (Mafia 2) + Jester (Neutral 1).
- 11 players: 9-core + Lookout (Town 7) + Framer (Mafia 3) + Jester
  (Neutral 1).
- 15 players: 11-core + Investigator, Bodyguard (Town 9) + Consigliere
  (Mafia 4) + Jester, Serial Killer (Neutral 2).
- Bedlam 30 (EXPERIMENTAL): Town 16 (Jailor, Doctor x2, Bodyguard x2,
  Sheriff, Investigator, Lookout, Veteran, Vigilante, Escort, Medium,
  Retributionist, Mayor, Citizen x2) + Mafia 6 (Godfather, Mafioso x2,
  Framer, Consigliere, Janitor) + Coven 5 (Coven Leader, Hex Master,
  Necromancer, Potion Master, Medusa) + Neutral 3 (Serial Killer,
  Arsonist, Jester).

The engine assigns Bedlam neutrals first, then Coven, then Mafia, then
Town, all by seeded shuffle so a given seed always deals the same table.
