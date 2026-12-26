# Skill paths, party roles, and different early enemies

Requested 2026-12-26: many skills per character that level up; party roles such as healer and buffer; different enemies at the start. Ragnarok Online was named as a reference for how skills are organised (points per level, skill levels, what needs what, healers, bards). Names, looks and numbers here are our own.

## Decisions

| Topic | Decision |
|---|---|
| Skills | 75: every class has a basic attack and two paths of seven skills (five to use, two always active). Skills go to level 10, always-active ones to 5. Levels 5 and 10 add something new, not only more damage. |
| Points | One per hero level after the first, one per region guardian beaten (floors 5, 10, 20, 30, 40, 50, 75, 100). Unlearn everything for Gold, free below level 15. |
| In a fight | The basic attack and six chosen skills. Keys 1, 2, 3, 4, Q, R. |
| Roles | Follow from the path most points went into: Tank, Damage, Weakener, Control, Healer, Buffer. Shown wherever a party is put together. Never forced. |
| Healer | Cleric, path of Mercy: heal, heal over time, cleanse, shields, revive from afar. |
| Buffer | New class Bard (lute): one song at a time follows the bard and strengthens everyone who hears it. Cleric's path of Dawn blesses and blocks blows. |
| Enemies hurt back | Lesser enemies can now poison, burn and slow heroes, so cleansing matters. |
| Early enemies | Ten new creatures. Each of the first ten floors has its own three; above them every region has five or six kinds, three per floor. |
| Skill still decides | Reactions stay the core. No skill dodges or parries for the player. |

## Shared rules (done, tested): `shared/src/skills.js`, `build.js`, `classes.js`, `foes.js`, `patterns.js`
Read the header comments. In a fight use `skillAt(id, level)`, never `SKILLS[id]`: it returns the finished numbers. `skillText(id, level)` gives the sentence with current and next values, `skillMilestones(id)` what levels 5 and 10 add. `build.js` has everything about learning. `UNIT_FLAG` replaces the private `FLAG` tables of the server and the client. `haste(stats, swift)` and `moveSpeed(stats, swift, slow)` take status strengths.
Numbers may be tuned by the balance step only. If the engine needs a field that is missing, add it to the header comment too.

## Engine: `server/src/game/fight.js`
`new Fight({ heroes })`: each hero now brings `skills: { [id]: level }` and `slots: [id]`. A hero can cast the basic attack and what is in `slots`. `view().me.skills` is `[basic, ...slots]`, `me.levels` is `{ [id]: level }`, `me.mods` is `modsOf(skills)`.

Statuses
- One of each kind per unit. A stronger one replaces a weaker one; an equal one extends it; a weaker one is ignored. Damage over time compares damage per second.
- Hero damage: attack x power x critical x (1 + might + focus) x broken x (1 + vsStatus and the assassin's own 20%, if the enemy has any harmful status) x (1 + vsSlow, if slowed or stunned) x (1 + sunder) x (1 + mark). `focus` is `FOCUS.bonus + mods.focusBonus`; broken is `1 + BREAK.bonus + mods.vsBroken`. `keen` adds to critical chance. `weaken` on a hero lowers their damage.
- `mark` is used up by the first cast other than a basic attack that hits; every hit of that cast profits.
- `aegis`: `value` blows do nothing and set the usual short mercy; it is not a hit for the performance score. `oath`: that share of the damage goes to the warrior who swore it (after the warrior's own guard, never below 1 HP), while they stand. `guard` and `weaken` as before.
- `swift` quickens `wind`, `dur` and walking. `slow` on a hero slows walking only. The movement check follows both, with 0.4 s of patience after a change. `tempo`: a skill used under it has `cd / (1 + value)`. `flow` adds to mana regeneration (base x (1 + value)); so do `mods.regenMana`.
- `veil` (unseen): no enemy sees the hero, bosses included, also when they are alone. Enemies go on with the others; if nobody is to be seen, they strike once more where they last saw someone and then search around that place. It ends with the hero's own blow, a parry, a taunt, by being hit, or with its time. The first blow out of it is an ambush: always critical and half as much again (the status can carry its own share), half of that again on top from behind. Against a boss it lasts 0.7 of its time, and enemies get used to it like to a stun. Every source gives it as `{ id: 'veil', time, value? }`. The rule is in `server/src/game/unseen.js`, its numbers in `shared/src/unseen.js`, what it looks like in `client/src/fight/unseen.js`.
- Enemy steps may `inflict` a status on whoever their blow, shot or ring actually hurts. Damage over time on heroes is `power` x the enemy's attack per second, after defense; it cannot take the last HP, is no hit, and breaks nothing the hero is doing.
- `mods.buffTime` lengthens what a hero grants to others. `mods.healing` strengthens healing given; `mods.overheal` turns that share of healing above full HP into a shield (at most 20% of maximum HP, 8 s). `mods.dot`, `mods.poise` strengthen damage over time and Break.
- Perfect answers: `perfectMana` (share of maximum mana), `perfectHaste` (seconds off every running cooldown), `beat` (songs stronger for 6 s). `riposte`: every parry of a blow deals attack x riposte to the attacker.

Skills with parts of their own: `pierce`, `sides` (damage share of the outer shots), `iframes`, `mendOnHit`, `execute`, `critIf` (a status id or `broken`), `rupture` with `keep` and `spreadTo`, `resetOnKill`, `freshDodges`, `leaves` + `leavesTime` (a field of that skill at the same level), `lingers { time, heal }` (a healing field), `keepSong`; in `aid`: `others` (not yourself), `onHit` (once per cast that hits something), `everyHit`, `shield.ownHpPct`, `heal.low` (times this below 35% HP), `raise.mercy`.
- Field: exists from its landing until `time` later; every `every` seconds it strikes with `power x every`, refreshes `to` on enemies and `aid` on heroes inside. A hero can have several.
- Song: works every 0.5 s on heroes (`aid`) or enemies (`to`) within `r + mods.songRange`. Starting another one lets the old one sound 5 s longer (the Bard's Encore), so two can overlap for a moment. Ends when the bard falls or leaves. `crescendo` applies the running song once with a time of `keepSong` to everyone in reach, ends it, and makes all songs ready.

New events (times in room time, `l` = skill level; existing ones keep their meaning)
| Event | Meaning |
|---|---|
| `cast { ..., s, l }` | now with the level |
| `field { id, by, s, l, x, z, r, born, until }`, `fieldEnd { id }` | a field appears; ends early |
| `song { by, s, l, r, born, until }`, `songEnd { by, s }` | a song starts (or changes its end); stops |
| `st { id, s, until, v }` | a hero got a status, or it changed; `until: null` while a song keeps it going; `until: 0` it was removed early |
| `ready { id, ready: { [skill]: time }, charges? }` | cooldowns (or dodges) changed outside a cast |
| `blocked { id, by }` | aegis stopped a blow |
| `dmg { ..., dot, oath? }` | also for heroes now; `oath`: taken for the ally the warrior swore to |
| `deny { ..., why: 'alone' }` | a skill that only helps others, with nobody in reach; costs nothing |
| `heal { ..., by }` | who healed |
`view()` also carries `fields`, `songs` and each hero's `st` list, so a reconnect shows everything.
Waves: the three kinds of a floor all appear when there are three or more enemies; otherwise two different ones.

## Hero data: `server/src/models`, `services`, `routes`
Character gets `skills` (Mixed) and `slots` ([String], in the order of the keys, null for a key left empty). A hero without them (made before this change) counts as `newSkills(classId)`, `newSlots(classId)` with all points unspent; nothing else about them changes. Balance scripts and tests build heroes with `spendPoints`.
- `POST /api/skills/learn { skillId, from }`: one level. `from` is the level the player saw; if it differs, 409. A newly learned skill goes on the first free key, and the page asks at once whether another is wanted.
- `POST /api/skills/slots { slots }`: exactly what `cleanKeys` would keep, else 400; 409 if one of the skills is not learned (any more), so that the page catches up. Any of the six keys may stay empty. A fight counts only the skills (`cleanSlots`); the page puts them on their keys with `keyOrder` from `client/src/fight/keys.js`.
- `POST /api/skills/suggest { path }`: `spendPoints` for that path.
- `POST /api/skills/reset { price }`: back to `newSkills`, for `resetCost(level)` Gold. `price` is what the player saw; if it differs, 409.
All run in a transaction on the locked hero, answer with `{ me, outcome }` like the inventory routes, and count for the next fight, not a running one.
Every change names the hero its page shows in the header `X-Hero`. If the account plays another one by now, the answer is 409 `changed` and nothing happens.
`me.character` gains `skills, slots, points, role`; hero summaries (party, town) gain `role`; `heroStats` everywhere gets the hero's `skills`. The fight result has `newPoints` and `opened` (skills that can be learned now and could not before) instead of `newSkills`.

## Screens
- **Hero page, Skills tab:** both paths side by side as trees that read bottom to top like the Tower or top to bottom, whichever is clearer; per skill: icon, name, level as "3 of 10", state (learned, can be learned, what is missing in words), and on selection the full text with next-level numbers, milestones at 5 and 10, cost and cooldown, a preview of the hero performing it, and one button "Learn" or "Raise to level 4". Points left always in sight. Six slots with their keys, filled by click or drag, also by keyboard. "Choose for me" per path. "Unlearn everything" with its price, behind a dialog. A badge on the menu's Hero entry while points are unspent.
- **Create page and landing page:** five classes, both paths with their roles.
- **Party page:** each member's role; when a role that helps is missing, one quiet sentence (for example "Nobody here can heal."). Never a rule.
- **Fight:** six skill slots with keys, a row of your own statuses with the time left, allies' bars with their important statuses, songs and fields drawn so that friend and enemy ground cannot be confused with red or gold warnings, floating text for heals. Phone: six skill buttons within thumb reach.
- **Results:** points gained and what can be learned now, with a button to the skills.

## Quality bar
- A level 1 hero of every class clears floor 1 as easily as before. Alone, no class is more than 12 points of clear rate from the average of the classes at floors 5, 10 and 20 with an average player.
- At floors 40, 60, 80 and 100: a party with a healer or a buffer clears clearly more often than one of only damage dealers played equally well; a party of five needs no fixed set of classes.
- The number of effects of a party of five keeps 60 frames per second, and warnings stay readable under them.
- Every rule above has a test. No client message can learn, slot or cast what a hero does not have.
