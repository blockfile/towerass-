# Effects on enemies, combos and growing reach

Requested 2026-12-26: more effects on enemies; effects that work together, "if frozen enemy like lightning attacks is more effective, then the ice attack is not that effective"; skills that reach further and hit harder when they are raised.

The one law, so that nobody needs the table in a fight: **the same again does little, the right other thing does much more.**

## Decisions

| Topic | Decision |
|---|---|
| Elements | Ten: blade, blunt, fire, ice, lightning, poison, light, shadow, arcane, sound. Every skill that does damage has one. |
| Effects | Eight new ones on enemies: frozen, wet, shocked, rooted, blinded, silenced, cursed, frightened. Burn, poison, bleed and stun take part in combos too. Slow, weaken, sunder and mark do not. |
| Who reacts | Skills with a cooldown. Basic attacks, songs and what a parry strikes back do not, so a combo is always something a player chose. |
| A combo | The whole cast does more damage to this enemy and uses the effect up. Only Overload leaves it. |
| The wrong element | Half the damage. Only if no combo fits at the same moment. |
| Alone and together | Every class can make at least two combos on its own, and every two classes one that needs both. |
| Reach | Grows with every level of every skill, by about a third up to level 10, before what levels 5 and 10 add. Help without a reach lasts longer instead. |
| Fair | Nothing holds an enemy for ever, and a boss never stops attacking. |

Everything is in `shared/src/effects.js`; `meet(skill, effects)` answers what a skill would meet, for the server and for the keys that light up.

## The table

Damage is that of the whole cast to this enemy. "To others" is a share of the skill's damage, once.

| Effect | Element | Combo | Damage | What happens |
|---|---|---|---|---|
| Frozen | Lightning | Overload | x2.2 | Lightning runs through the ice to others near. The ice stays. To others: 50%, up to 3 within 5 m. |
| Frozen | Blunt | Shatter | x2.2 | The ice bursts and its splinters hit everyone near. To others: 50%, up to 6 within 3 m. |
| Frozen | Fire | Thaw | x1 | The ice melts, and the enemy is wet. Wet for 6 s. |
| Wet | Lightning | Discharge | x2.2 | The water carries it everywhere, and the enemy is shocked. Shocked for 6 s. |
| Wet | Ice | Flash freeze | x2 | The water freezes at once, and the enemy with it. Frozen for 2.5 s. |
| Wet | Light | Prism | x2.5 | The light breaks in the water and strikes others near. To others: 40%, up to 3 within 5 m. |
| Burn | Poison | Explosion | x2.2 | The poison catches fire and blows up. To others: 50%, up to 6 within 3 m. |
| Burn | Sound | Wildfire | x2.2 | The sound fans the flames and carries them to everyone near. Within 4.5 m. |
| Burn | Ice | Steam | x1 | The fire goes out in a cloud of steam that blinds. Blinded for 2.5 s. |
| Poison | Fire | Combustion | x1.8 | The rest of the poison burns in one blow. |
| Shocked | Blunt | Thunderclap | x2 | The blow drives the charge out of the enemy and into the next. To others: 50%, up to 2 within 5 m. |
| Shocked | Arcane | Cascade | x1.8 | The charge carries the magic on to others near. To others: 40%, up to 3 within 5 m. |
| Bleed | Shadow | Blood scent | x1.5 | The shadow drinks: the rest of the bleeding happens at once. |
| Bleed | Poison | Taint | x2 | The poison goes straight into the blood. |
| Stun | Blade | Clean cut | x2.5 | A stunned enemy cannot turn the blade aside. The pain wakes it. |
| Stun | Sound | Rude awakening | x2.5 | The noise tears the enemy out of its stupor. |
| Rooted | Fire | Pyre | x2 | What holds its feet goes up in flames. |
| Rooted | Blunt | Crush | x2.2 | It cannot give way: the blow fills twice as much of the Break bar. |
| Blinded | Blade | Blindside | x2.2 | It does not see the blade coming. |
| Blinded | Shadow | From the dark | x2.2 | It strikes out of a darkness only the enemy sees. |
| Silenced | Arcane | Unravel | x2.5 | Without a word to hold it, its own magic comes apart. |
| Silenced | Shadow | Silent kill | x2.5 | Nobody hears it cry out. |
| Cursed | Light | Exorcism | x2.2 | The light burns the curse out of the enemy. |
| Cursed | Ice | Grave chill | x2.2 | The curse lets the cold in to the bone. |
| Frightened | Blade | Cut down | x2.5 | The blade meets a turned back. |
| Frightened | Light | Reckoning | x2.5 | There is nowhere to hide from the light. |
| Frightened | Sound | Panic | x2.2 | The fear jumps to everyone near. Within 4.5 m. |

| Effect | Does half | |
|---|---|---|
| Frozen | Ice |  |
| Wet | Fire | and the effect is gone |
| Burn | Fire |  |
| Poison | Poison |  |
| Shocked | Lightning |  |
| Bleed | Fire | and the effect is gone |
| Stun | Blunt |  |
| Rooted | Arcane |  |
| Blinded | Light |  |
| Silenced | Sound |  |
| Cursed | Shadow |  |
| Frightened | Shadow |  |

Two or three right elements for each effect and one wrong one; a test counts them.

## What enemies do with an effect

| Effect | A lesser enemy | A boss | Tires as |
|---|---|---|---|
| Stun | Cannot move or act. | Moves, turns and recovers more slowly. | one patience |
| Frozen | Cannot move or act. | Moves, turns and recovers about half as fast. | one patience |
| Wet | Turns half as fast: step aside and its blow misses. | Turns a third slower. | never |
| Shocked | Drops what it was about to do, and blows fill its Break bar 30% faster. | Blows fill its Break bar 30% faster. | only the start |
| Rooted | Cannot walk, leap or charge. It still strikes whoever is near. | Cannot leap, charge or step through shadows, and walks a third as fast. | roots |
| Blinded | Cannot follow you, and its blows and shots go astray. | Cannot follow you while it aims, and misses its mark a little. | blindness |
| Silenced | Casts and shoots nothing. | Casts and shoots nothing, unless it knows nothing else. | silence |
| Cursed | Hurts itself with every attack. | Hurts itself with every attack. | never |
| Frightened | Runs away and starts no attack. | Backs away between its attacks. | one patience |
| Burn, poison, bleed | lose HP every second | the same | never |

**Used to it.** What takes away an enemy's choices lasts its full time once, then 60% and 30% on lesser enemies (80% and 60% on bosses), and the fourth time nothing at all ("Used to it"), until 8 s after the last one ended. Stunned, frozen and frightened share one patience. The Break of a lesser enemy and the start a shock gives it tire in the same way. Damage and damage over time never tire.

## Which skill brings what

Reach at levels 1 / 5 / 10 in metres. * only on lesser enemies.

| Skill | Element | Reach | Effects on enemies |
|---|---|---|---|
| Strike (Warrior) | blade (basic attack) | Reach 3 / 3.45 / 4.2 | - |
| Shield bash (Warrior) | blunt | Distance 3 / 3.2 / 3.5; Width 2.2 / 2.55 / 2.95 | stun 1.6 s; at 10: stun 1.6 s, weaken 5 s |
| Oathguard (Warrior) | - | For allies 14 / 16.05 / 18.65 | - |
| Earthshaker (Warrior) | blunt | Radius 4.6 / 5.7 / 6.6 | slow 4 s, rooted 2.5 s, stun 1.2 s*; at 10: slow 4 s, rooted 2.5 s, stun 1.2 s*, sunder 5 s |
| Unbroken line (Warrior) | - | For allies 10 / 11.5 / 13.35 | - |
| Whirlwind (Warrior) | blade | Radius 3.5 / 4 / 4.9 | - |
| Rend (Warrior) | blade | Reach 3.4 / 3.9 / 4.55 | bleed 6 s; from 5: bleed 9 s; at 10: bleed 9 s, sunder 6 s |
| Executioner (Warrior) | blade | Distance 7 / 7.5 / 8.15; Radius 2.6 / 3 / 3.45 | - |
| Battle trance (Warrior) | - | Against enemies 4.5 / 5.15 / 6 | frightened 2.5 s |
| Skysplitter (Warrior) | blade | Length 12 / 12.9 / 14; Width 2.6 / 3.65 / 4.25 | sunder 6 s |
| Twin fangs (Assassin) | blade (basic attack) | Reach 2.5 / 2.85 / 3.35 | - |
| Venom blade (Assassin) | blade | Distance 5 / 5.35 / 5.85; Width 1.8 / 2.05 / 2.4 | poison 6 s; from 5: poison 9 s |
| Numbing dart (Assassin) | poison | Range 12 / 13.8 / 16 | weaken 6 s; from 5: weaken 6 s, slow 6 s |
| Venom cloud (Assassin) | poison | Radius 3 / 3.85 / 4.5 | poison 3 s; at 10: poison 3 s, sunder 1.5 s |
| Rupture (Assassin) | blade | Reach 3 / 3.45 / 4 | bleed 5 s |
| Thousand stings (Assassin) | poison | Range 9 / 10.35 / 12 | poison 6 s |
| Fan of knives (Assassin) | blade | Range 10 / 11.5 / 13.35 | -; from 5: bleed 4 s; at 10: bleed 6 s |
| Shadowstep (Assassin) | shadow | Distance 10 / 11.5 / 13.35 | -; at 10: mark 6 s |
| Smoke veil (Assassin) | - | Against enemies 4 / 4.6 / 5.35 | blinded 3 s; the assassin is unseen for 3 / 3.4 / 4 s |
| Deathmark (Assassin) | shadow | Reach 3.2 / 3.65 / 4.25 | -; from 5: sunder 6 s |
| Moonless night (Assassin) | shadow | Radius 6.5 / 7.45 / 8.65 | cursed 8 s |
| Arcane bolt (Mage) | arcane (basic attack) | Range 13 / 14.95 / 17.35 | - |
| Fireball (Mage) | fire | Range 14 / 16.05 / 18.65; Explosion 2.5 / 3.4 / 3.95 | burn 4 s |
| Arc lightning (Mage) | lightning | Length 12 / 12.9 / 14; Width 1.3 / 2.05 / 2.35 | stun 0.8 s*, shocked 5 s |
| Cinderfield (Mage) | fire | Radius 3 / 3.85 / 4.5 | burn 2 s |
| Starfall (Mage) | arcane | Radius 3.8 / 4.35 / 5.05 | -; from 5: rooted 2 s |
| Cataclysm (Mage) | fire | Radius 5.4 / 6.5 / 7.55 | burn 6 s |
| Frost nova (Mage) | ice | Radius 5 / 5.75 / 6.65 | slow 4 s, frozen 2 s; from 5: slow 6 s, frozen 2 s |
| Ice lance (Mage) | ice | Range 14 / 16.05 / 18.65 | -; at 10: slow 3 s |
| Spellweave (Mage) | - | For allies 14 / 16.05 / 18.65 | - |
| Blizzard (Mage) | ice | Radius 5 / 6.1 / 7.05 | slow 1.5 s, wet 3 s |
| Smite (Cleric) | light (basic attack) | Reach 3 / 3.45 / 4 | - |
| Mend (Cleric) | - | For allies 14 / 16.05 / 18.65 | - |
| Renewal (Cleric) | - | For allies 14 / 16.05 / 18.65 | - |
| Purify (Cleric) | - | Against enemies 5 / 5.75 / 6.65; For allies 7 / 8.05 / 9.35 | wet 8 s |
| Sanctuary (Cleric) | - | Against enemies 4.5 / 5.15 / 6; For allies 9 / 10.35 / 12 | frightened 2.5 s |
| Radiance (Cleric) | light | Radius 5 / 6.1 / 7.05; For allies 6 / 7.6 / 8.8 | blinded 2 s; at 10: blinded 2 s, weaken 4 s |
| Blessing (Cleric) | - | For allies 16 / 18.35 / 21.35 | - |
| Aegis (Cleric) | - | For allies 16 / 18.35 / 21.35 | - |
| Judgement (Cleric) | light | Radius 2.8 / 3.65 / 4.2 | weaken 6 s, cursed 6 s; at 10: weaken 6 s, cursed 6 s, mark 8 s |
| Daybreak (Cleric) | light | Radius 4.6 / 5.3 / 6.15 | mark 10 s |
| Struck chord (Bard) | sound (basic attack) | Range 9.5 / 10.9 / 12.65 | - |
| Hymn of valor (Bard) | - | Radius 9 / 10.35 / 24 | - |
| Quickstep (Bard) | - | Radius 9 / 10.35 / 24 | - |
| Hearthsong (Bard) | - | Radius 9 / 10.35 / 24 | - |
| Crescendo (Bard) | - | Against enemies 4.5 / 5.15 / 6; For allies 12 / 13.8 / 16 | frightened 2.5 s |
| Dissonance (Bard) | sound | Reach 5.5 / 6.3 / 7.7 | silenced 2.5 s; from 5: silenced 2.5 s, slow 3 s |
| Lullaby (Bard) | sound | Radius 3.2 / 4.25 / 4.95 | slow 5 s, stun 2.6 s; at 10: slow 5 s, stun 2.6 s, weaken 5 s |
| Dirge of doubt (Bard) | - | Radius 9 / 10.35 / 24 | weaken 1.4 s; from 5: weaken 1.4 s, sunder 1.4 s |
| Shatterpoint (Bard) | sound | Length 12 / 12.9 / 14; Width 1.8 / 2.85 / 3.3 | mark 8 s |
| Requiem (Bard) | sound | Radius 8 / 11 / 12.8 | sunder 6 s; from 5: sunder 6 s, cursed 8 s |

## Odd cases

- **Several effects at once.** The combo with the most damage counts, one per cast and enemy. The other effects stay for the next skill.
- **Many hits.** What a cast meets is decided when it first touches an enemy and holds for all its hits, also when the effect is gone by the second. An effect that arrives between two hits counts for the next cast.
- **Fields** meet an effect once per enemy, at the first touch, however long they lie there. Ground that a skill leaves behind belongs to the cast that left it. What a field keeps wet or burning is told to the players only when its end has moved by more than 0.3 s.
- **Songs** never react.
- **Bursts** (lightning, splinters, fire that goes on to others) set off no further combos, and one cast bursts over the same enemy once.
- **An ally's effect** counts like one's own. All damage of a combo belongs to whoever struck; the event names who had prepared it.
- **A blow on its way.** Stun, ice and Break take it back, with its warning, also after the flash. Fear, roots, silence and shock only take back what has not flashed yet; what has flashed lands as the ground says. A boss gives up nothing but leaps, charges and spells under roots or silence, before the flash.
- **Blinded.** The blow is aimed beside its target from the start, so the ground is right from the start. It does not turn any more.
- **Frightened at the edge.** It runs along the wall instead of into it.
- **Nothing it can do.** A silenced shooter waits. A silenced boss that knows nothing but spells casts all the same.
- **Those a boss calls** are lesser enemies in every way.
- **A boss that changes at half its HP** keeps its effects, and its patience. At its entrance nothing touches it, bursts neither.

## What the server tells

In full at the top of `server/src/game/fight.js`. In short: enemies' effects come as `st` with their real end like those of heroes; `combo { id, by, c, s, with?, to? }` once per cast and enemy; `dmg` carries the element `e`, `up` for a combo's blow, `low` for a resisted one, `c` for what a combo did on top; `shrug { id, s }` when an enemy is used to it. Snapshots carry no statuses any more.

## Balance

Bosses have a little more HP: `steadyDps` in `shared/src/stats.js` for what the effects add, `TOGETHER` for each further hero, because a party sets up combos for each other without trying. Measured with `node server/scripts/balance.mjs`; `--combos=well` lets the simulated player choose skills by what they meet, without it they meet by accident.

- Someone who does not care about combos climbs about as fast as before: alone 5% quicker to 9% slower by path, in parties about 4% quicker, and clears as often.
- They still make many combos by accident, so knowing the order alone brings little: up to 6% quicker. More comes from choosing for it: up to 19% quicker alone with other keys, if one gives up some defence, and about 12% in a party whose skills prepare each other.
- A hero without any of the new skills loses nothing: no number of an older skill went down.
