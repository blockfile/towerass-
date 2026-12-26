# The Ascension: core game

Based on *The Ascension Project Design Document* v1.1 (section numbers below refer to it).
Approved 2026-12-26 as a turn-based, 10-floor game. **Revised the same day at the user's request: real-time skill-based combat, 100 floors with 100 bosses, and live parties.** This version replaces the first.

The town and wallets spec and the skills and roles spec replace this one where they differ.

## Stages

1. **Core game (this spec)**: accounts, 5 classes, 100 floors, 100 bosses, solo and live party play, loot, inventory, enhancement, Gold.
2. Token economy: $ASCEND ledger and budgets, withdrawals on Solana devnet.
3. Marketplace: fixed-price auction house, Gold first.
4. Leaderboards, seasons, guilds.

The UI does not mention stages 2 to 4 as available.

## Decisions

| Topic | Decision |
|---|---|
| Combat (§16) | Real-time action seen from above: move, aim, attack, dodge, parry. Player skill decides. |
| Art | All 3D is built in Three.js code. No model or texture files. |
| Classes (§2.2) | Warrior, Assassin, Mage, Cleric, Bard. |
| Tower (§2.4) | 100 floors in the document's 8 regions. One boss per floor: own name, look and attack set, assembled from shared body types and a shared attack library. |
| Party (§3.2) | 1–5 players. Join by code or from the open list. |
| Levels | 1–100, so level tracks floor. Every floor needs a level, see [The level a floor needs](#the-level-a-floor-needs). |
| Difficulty (§3.4) | The document's five tiers and multipliers, on every floor. |
| Sign-in | Email and password, or a wallet. httpOnly cookie. |
| Stack | JavaScript ES modules, npm workspaces `shared`, `server`, `client`. Express, `ws`, MongoDB; React, Vite, Tailwind, Three.js. |
| Ports | API and WebSocket 4100, client 5180. |

## Combat

**Controls:** WASD move, mouse aims, left click attacks, right click parries, Space dodges, 1–4, Q and R skills, Z and X potions, E revives. Touch: left thumb moves, buttons on the right.

**Reading an attack.** Every enemy attack has three moments:
1. *Warning*: its shape appears on the ground. How long it is held varies, so its timing cannot be memorised.
2. *Flash*: the shape and the attacker flash. The attack lands a fixed `lead` later: 0.65 s on floor 1, shrinking to 0.33 s on floor 100.
3. *Impact*.

**Answers:** walk out of the shape, or press dodge or parry **after the flash and before the blow**. Red blows can only be dodged; gold ones can also be parried. The colour shows from the start of the warning.
- Pressing before the flash fails. An early parry also gives up the chance to parry that blow, so mashing never works.
- Perfect: answered within 0.27 s of the flash. A perfect dodge or parry grants Focus (30% more damage for 3 s) and restores 2.5% HP; a perfect dodge returns its charge.
- Parry: cancels the blow and fills the enemy's Break bar, more when perfect. A broken enemy is helpless for 4 s and takes 50% more damage.
- Shots and rings have no flash. Step past them, dodge through them (0.30 s of invulnerability), or parry shots.

**Every attack can be avoided by one player.** No mechanic requires a second person.

**Recommended party size** is 1 for floors 1–20, then 2, 3, 4 and 5 for each further 20 floors. Enemy HP is set for that size and does not drop for a smaller party. A larger party raises it. So a lone hero on floor 100 faces five heroes' worth of HP with a 0.33 s window: possible, and rare.

**Reaction time** is the delay from flash to a dodge or parry that answered it. The game shows the average after each fight and keeps it on the hero.

**Performance (§5.3)** is graded S, A, B or C from hits taken, reaction time and the share of blows answered, and multiplies EXP and Gold by 0.85 to 1.3. In a party the pay also depends on having taken part: see the market design, "Pay by taking part".

## The level a floor needs

`levelFor(floorId, difficultyId) = min(100, floor + round(itemLevel × min(1, floor / 20)))` in `shared/src/floors.js`, with the item level a difficulty adds: 0, 4, 8, 12, 16. No list of numbers is kept anywhere, so the levels follow when the difficulties change.

| Floor | Normal | Hard | Nightmare | Abyssal | Legendary |
|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | 2 | 2 |
| 2 | 2 | 2 | 3 | 3 | 4 |
| 3 | 3 | 4 | 4 | 5 | 5 |
| 5 | 5 | 6 | 7 | 8 | 9 |
| 10 | 10 | 12 | 14 | 16 | 18 |
| 15 | 15 | 18 | 21 | 24 | 27 |
| 20 | 20 | 24 | 28 | 32 | 36 |
| 40 | 40 | 44 | 48 | 52 | 56 |
| 60 | 60 | 64 | 68 | 72 | 76 |
| 80 | 80 | 84 | 88 | 92 | 96 |
| 90 | 90 | 94 | 98 | 100 | 100 |
| 100 | 100 | 100 | 100 | 100 | 100 |

**Why these.** On Normal it is the level a hero has who clears every floor once, one less at a few floors. For the other difficulties it is the level at which a simulated average player in the recommended party wins about three fights of four, or a little more: on floor 10 those were 7, 9, 12 and 13, on floor 20 they were 20, 24, 32 and 36. From floor 20 up it is also the level of the gear found there. Below that a level weighs more, so only a part is asked.

**Nobody gets stuck.** A clear pays 0.85 to 1.3 of a floor's EXP, the first one as much again, and a level costs 2.05. Whoever clears with a low grade falls behind by a tenth of a level a floor and is one win short now and then. The place to make up for it is the highest floor that pays in full (`trainingPlace` in `shared/src/economy.js`): the smaller rewards for farming begin seven levels above a floor. A hero whose friends took them far above the floors they have opened themselves has no such floor. They climb on from their own, and `levelComesAt` says how far. What a win pays, with the first clear and the smaller rewards counted in, is `winPays`, which the screens show and a test holds against the real rolls.

**Who is checked.** `entryBlock` says why a hero cannot enter: the floor below is not cleared, the easier difficulty is not, or the level is too low. Screens and server both ask it.
- A fight starts only when every hero in it has the level. The check is part of the transaction that claims them.
- The leader also needs the floor and the difficulty opened. They cannot make a party for a place they may not enter, or take one there. A new leader who may not enter the floor falls back to the highest one they may.
- Anyone may join. Being ready takes the level, and another floor takes readiness away.
- An invitation names the floor and its level. When the party goes somewhere else, whoever still has one is told.

**What the screens say.** One reason at a time, the one that comes first, and one button to where the hero can fight now. Every difficulty can be looked at, also a locked one, because only then can the panel say what opens it.

## Integrity and fairness

- The server runs every fight at 30 ticks a second and decides all damage, drops and rewards.
- A client owns its own movement, but the server caps it: speed plus dodge distance form a budget, and moves beyond it are corrected.
- Presses carry a timestamp on the synchronised clock. The server accepts it only within the last 0.25 s, and settles each impact 0.12 s late, so ordinary latency does not turn a good dodge into a hit.
- A reward is unique per fight and hero, and is written in one transaction.
- Everything is validated and rate limited. Random state never leaves the server.

## Fight engine: `server/src/game/fight.js`

Pure: no sockets, database or clock. Times are seconds on the room's clock.

```js
new Fight({ floorId, difficultyId, heroes: [{ characterId, name, classId, level, stats, look, potions, skills, slots }], seed })
fight.input(characterId, msg)   // a validated 'in' | 'cast' | 'dodge' | 'parry' | 'potion' | 'revive' message
fight.step(now)                 // advance to `now`; returns events to broadcast, in order
fight.snapshot()                // compact unit list for the regular broadcast
fight.view(characterId)         // full state for joining or rejoining
fight.setOnline(characterId, online)
fight.forfeit(characterId)      // leaves the fight; counts as fallen
fight.result                    // null while running, then { won, progress, duration, heroes: [{ characterId, ... skill, performance }] }
```

## Protocol: WebSocket at `/ws`, signed in by the session cookie, acting as the selected hero

One socket per account; a newer one replaces the older (close code 4000). A replaced page stays away until its player chooses to play there. All messages are JSON `{ t, ... }`.

Party, client to server: `party.create {floorId, difficultyId, open}`, `party.join {code}`, `party.leave`, `party.set {floorId?, difficultyId?, open?}`, `party.ready {ready}`, `party.kick {characterId}`, `party.start`, `party.list`.
Server to client: `party {party}` (null when not in one), `party.list {parties}`, `error {code, message, re}`, `fight.go {fightId}`.
`party = { code, leaderId, floorId, difficultyId, open, fighting, members: [{ characterId, name, classId, level, role, power, look, ready, online }] }`

Fight, client to server:
- `sync {c}` answered by `sync {c, s}` with `s` = room time
- `fight.join {fightId}`, `fight.leave {fightId}`
- `in {x, z, yaw, at}` about 20 times a second
- `cast {skill, x, z, yaw, tx, tz, at}`, `dodge {x, z, dx, dz, at}`, `parry {x, z, yaw, at}`, `potion {id}`, `revive {target, on}`

Server to client:
- `fight.state {now, fight}` on joining
- `f {now, u, e}`: units and events, up to 30 times a second
- `fight.end {result}`: this hero's own result, including rewards

**Entering:** solo is `POST /api/fights {floorId, difficultyId}` answering `{fight: {id}}`. A party starts with `party.start`; everyone receives `fight.go`. A party may enter a floor its leader has unlocked, if every hero has [the level it needs](#the-level-a-floor-needs). Each hero earns progress only on floors they have unlocked, and always earns EXP, Gold and loot.
**Leaving and dropping:** a solo fight pauses while its player is offline, for up to 60 s, then is forfeited. In a party the hero stands idle and vulnerable, and is forfeited after 60 s. Fights live in memory; a server restart ends them without penalty.

## Visual direction

The tower at last light. Plum dusk rather than black, bone text, ember for the main action, verdigris for mana and support. Panels are chamfered like cut stone, matching the faceted 3D. Grenze Gotisch for display, Alegreya Sans for reading. The tower is the memorable element: the landing page climbs it as you scroll.
On the arena floor, red and gold belong to attack warnings only.

## Quality bar

- Engine, loot, rules, party and API tests pass.
- A simulation with modelled players (reaction time and error rate) shows: average players clear early floors alone, need the recommended party higher up, and only prodigy-level play clears floor 100 alone (about 6 in 10; by class: Cleric 83%, Warrior 40%, Assassin 35%, Mage 25%).
- A real-browser playthrough: register, create, fight, loot, equip, enhance, buy; two browsers clear a floor as a party; reconnect mid-fight.
- 60 frames per second on a normal desktop GPU, and no frame over 50 ms once a fight has started. Shaders and effects are therefore drawn once behind the loading screen, before the server is told that the player is ready. Usable on a phone, by keyboard outside fights, and with reduced motion.
