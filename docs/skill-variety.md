# Skill variety review

The audit covered six classes and twelve promotions. It counted a skill as an action if it can be put on a key. Basic attacks, follow-ups on an existing key, and borrowed skills are excluded from the table. Both options at a specialization fork are counted in the catalogue. A character still chooses only one.

## Findings

The Archer could learn two similar damage-over-time arrows, and both promotions added single shots, area volleys and short buffs. Every promotion used the same four attacks, two boosts and five passive bonuses in its advanced tree. Several automatic loadouts filled the keys with attacks and left out actions needed by the character's own passives.

The first-job Archer now has nine actions and five passives. The other five classes each have ten actions and four passives. One first-job passive per class gained a situational effect or replaced an action. All promotions still have sixteen choices, including one same-key chain.

| Promotion | Actions before → after | Passives now | Playstyle emphasis |
| --- | ---: | ---: | --- |
| Sharpshooter | 9 → 6 | 9 | Spacing, shot timing and finishing power |
| Ranger | 9 → 6 | 9 | Traps, control and escaping pressure |
| Holdfast | 10 → 8 | 7 | Guarding and counterattacks |
| Reaver | 10 → 8 | 7 | Wounds and low-health decisions |
| Plaguewright | 9 → 7 | 8 | Poison duration and resource recovery |
| Duskwalker | 9 → 7 | 8 | Ambushes and repositioning |
| Stormcaller | 9 → 7 | 8 | Reactions and movement after casting |
| Winterwright | 10 → 8 | 7 | Control and defensive recovery |
| Wellkeeper | 10 → 8 | 7 | Single-target rescue and cleansing |
| Dawnhammer | 10 → 8 | 7 | Close-range magic and Break |
| Warsinger | 9 → 7 | 8 | Maintaining and switching songs |
| Gravesinger | 10 → 8 | 7 | Disruption and timed defenses |

## Design references

[Ragnarok Online's Hunter](https://irowiki.org/wiki/Hunter) has distinct bow, trap and automatic follow-up builds. The separate directions informed the two Archer promotions. [Guild Wars 2 Marksmanship](https://wiki.guildwars2.com/wiki/Marksmanship) and [Diablo III Demon Hunter passives](https://kr.diablo3.blizzard.com/en-us/class/demon-hunter/passive/) illustrate positioning and target state as decisions a player can make without pressing another attack key.

[Warrior traits](https://wiki.guildwars2.com/wiki/List_of_warrior_traits), [Elementalist traits](https://wiki.guildwars2.com/wiki/List_of_elementalist_traits) and [Elemental Exposure](https://eu.diablo3.blizzard.com/en-us/class/wizard/passive/elemental-exposure) informed the use of successful actions, damage types, and support timing as triggers. The effects and numbers here use The Ascension's combat rules.

## Save and combat checks

The 27 converted skills keep their IDs and rank costs. Viper coating retains ten ranks. Converted skills release their keys through the existing loadout validator, including saved layouts. A passive cannot be cast directly. Triggers check successful hits, with recovery limits tracked per hero. Channel pulses may sustain an existing sequence without adding extra links. Direct support still follows the chosen hero.

Run `node server/scripts/skill-audit.mjs` to exercise the 2,340 ranks of the 324 definitions. The server's `fight.techniques` and `fight.sequences` tests cover timed effects, repeated hits, saved builds and follow-ups. In the simulations, losing access to revival and sustained healing caused more wipes. The automatic Wellkeeper and Warsinger layouts now reserve space for those roles.

## Repeat-farming sample

The commands below use skilled bots and fixed seeds. Durations include waves, estimated travel, stairs and the boss. Failed attempts are counted separately. These measurements describe the sample. Fights have no hard time limit from this change.

```sh
node server/scripts/farming.mjs 4 81,90,100 normal,legendary 5,8 skilled
node server/scripts/farming.mjs 2 82-89,91-99 legendary 5,8 skilled
```

| Difficulty | Players | Floors | Clears | Longest clear |
| --- | ---: | --- | ---: | ---: |
| Normal | 5 | 81, 90, 100 | 12/12 | 7m 08s |
| Normal | 8 | 81, 90, 100 | 12/12 | 7m 09s |
| Legendary | 5 | 81–100 | 43/46 | 8m 53s |
| Legendary | 8 | 81–100 | 39/46 | 9m 43s |

A separate 16-seed stress test on Legendary floor 100 produced 13 five-player wins and 9 eight-player wins, compared with 14 and 10 before the changes. This test reuses the first four seeds, so those results are kept separate. Individual party composition and execution can change the outcome.
