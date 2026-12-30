# Tower expeditions

On Floors 1–99, **Explore** starts a connected map. Press **M** or click the map and choose a destination to follow the trail. Manual movement stops navigation. Hold **Tab** to sprint and press **Space** to jump while travelling. In a fight, move out of a trap or use dodge.

- Each walkway has a moving pack of 2–5 enemies and a timed trap. Packs appear as red dots. Press **M** to follow a pack or select a destination. Auto-walk stops when a pack engages. You can draw enemies onto a plate and dodge its strike.
- The party needs road kills equal to 70% of the main path’s roaming enemies, rounded up. Kills on side paths count too. Finish any active fight before taking the stairs. Roaming enemies can drop their regular cards on victory. Road packs grant no checkpoint or room mana refill.
- Gold stars mark rare packs. There is one on the main path, a second on a side path from Floor 6 and a third from Floor 76. A cleared rare pack adds one ember per hero on victory.
- Clear the patrols in any order. Watch for ambushes, bodyguards and crowned leaders. The miniboss is optional on 1–10 and required from 11–99.
- Minibosses stay in their own chambers. A defeated miniboss shuts off the traps, weakens the boss by 4%, and adds 25% embers on victory. When out of combat, stand within five metres of its clearing to take the shortcut to the furthest cleared patrol on the main road, or to the entrance if you hunted it first.
- Clearing the required encounters opens the stair and adds 15% gold on victory. The optional cache can contain either supplies and treasure, or another enemy.
- Scouts can wake separate patrols. Use **Join fight** to follow a teammate. Enter opens party chat. Voice is opt-in and starts muted.
- After the first clearing, a party wipe during an approach fight rallies everyone once at the latest checkpoint. It preserves enemy health, kills, and supplies already spent. This does not apply in the boss arena.
- At the stair, everyone present starts the seal immediately. A strict majority can trigger the gathering countdown. The party ascends together.
- **Farm** uses the shorter guard-room route. Every participating hero needs a recorded win on this floor at any difficulty. A party leader changing routes resets readiness. Unlocking a floor without clearing it does not unlock Farm. Boss retries retain the existing stair rules.
- Floor 100 retains its quiet memorial approach and final battle.

The [design atlas](dungeon-atlas.html) contains the original sketches and proposed story interactions. The playable routes use the roads, sites and named minibosses with shared combat and traversal mechanics. The sketches include ideas for future interactions.

## Measuring pace

Run this from the repository root with the dependencies installed.

```sh
node server/scripts/journey.mjs 1 81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99 normal,legendary 8 both
```

Both routes use the same seed per floor and a skilled party of eight with progression gear and a boss-specific weapon element. The simulation runs at 30 ticks per second, sprints between objectives, and skips the repeat seal. Explore visits every patrol, the miniboss and the cache, clearing packs along the way. The time reported as `road` measures combat with roaming packs outside of simultaneous camp fights. Times include movement, combat and ascent. They exclude loading and human decision time. First clears also need the stair puzzle. A run can take longer or fail.

### Eight-player benchmark on 30 December 2026

Across 76 simulations, all 38 Farm runs cleared in 4:56–8:49. All 19 Normal expeditions cleared in 15:06–18:03. Of 19 Legendary expeditions, 16 cleared in 17:28–19:55. The other three parties wiped at the boss. The party defeated 69–119 roaming enemies per expedition. No run timed out. This is one lineup and seed per floor. Times marked "wipe" show the time until defeat.

| Floor | Explore Normal | Explore Legendary | Farm Normal | Farm Legendary |
| --- | ---: | ---: | ---: | ---: |
| 81 | 15:42 | 17:39 | 5:39 | 7:23 |
| 82 | 16:46 | 19:25 | 6:28 | 8:03 |
| 83 | 16:26 | 19:29 | 6:16 | 8:10 |
| 84 | 16:33 | 18:42 | 5:30 | 8:03 |
| 85 | 18:03 | 19:51 | 6:14 | 7:52 |
| 86 | 18:03 | 19:15 | 5:23 | 6:39 |
| 87 | 16:35 | 18:04 | 6:01 | 7:42 |
| 88 | 17:31 | 18:53 wipe | 5:28 | 7:55 |
| 89 | 16:18 | 18:27 | 6:19 | 8:01 |
| 90 | 16:23 | 18:21 | 6:48 | 8:49 |
| 91 | 16:48 | 19:31 | 5:48 | 7:28 |
| 92 | 17:34 | 20:03 wipe | 6:32 | 8:17 |
| 93 | 17:13 | 19:55 | 6:47 | 8:11 |
| 94 | 16:15 | 18:34 | 5:27 | 7:02 |
| 95 | 17:29 | 19:53 | 6:02 | 7:44 |
| 96 | 15:19 | 17:28 | 5:09 | 7:11 |
| 97 | 17:16 | 19:00 | 5:57 | 7:38 |
| 98 | 17:58 | 21:24 wipe | 5:26 | 7:19 |
| 99 | 15:06 | 17:53 | 4:56 | 6:20 |
