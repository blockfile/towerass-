# Farming the Tower

## Elemental weapons on floors 81–100

Run `node server/scripts/farming.mjs 1 81-100 normal,legendary 5,8 skilled prepared` from the repository root. The prepared setting selects a Forge element for each boss. These simulations use one skilled lineup with gear earned through progression and one seed per floor. The full run includes waves, estimated travel and stairs. Times below cover wins only.

| Difficulty | Heroes | Wins | Boss time | Full run | Mean full run |
|---|---:|---:|---:|---:|---:|
| Normal | 5 | 20/20 | 5:05–6:54 | 5:58–7:53 | 6:44 |
| Normal | 8 | 20/20 | 4:48–6:31 | 5:29–7:27 | 6:25 |
| Legendary | 5 | 20/20 | 6:38–7:55 | 7:35–9:07 | 8:22 |
| Legendary | 8 | 17/20 | 6:21–8:33 | 7:17–9:20 | 8:24 |

The eight-player Legendary party wiped on floors 88, 91 and 92. No successful run exceeded ten minutes. There is no time limit. Team composition, gear and play can change these results.

A separate check used a different lineup with fully enhanced Legendary gear and late-game cards on floors 81, 88, 91, 92, 93, 99 and 100. All 28 runs cleared. The fastest Normal boss fell in 3:40 on floor 92. These runs show what optimized parties can achieve. The two lineups differ, so the time difference cannot be attributed to cards alone.

## Previous benchmark before elemental weapons

**626 repeat attempts** across all 100 floors produced 595 wins, 31 defeats and no timeouts. The longest clear was 9:57, rounded up. The test measures full runs including waves and estimated travel. There is no forced defeat at 10:00. A party that waits between rooms or survives with very little damage output can take longer.

### Legendary difficulty

| Floor | Five heroes before | Five now | Wins | Eight heroes before | Eight now | Wins |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 81 | 29:18 | 7:55 | 4/4 | 40:44 | 8:35 | 4/4 |
| 90 | 33:49 | 8:39 | 4/4 | 37:41 | 8:46 | 4/4 |
| 95 | 32:41 | 8:37 | 4/4 | 34:11 | 8:40 | 4/4 |
| 100 | 34:34 | 8:21 | 10/12 | No wins | 9:21 | 9/12 |

The previous times come from the same skilled profiles and seeds at `8d44cb1`. The old five-player time on Floor 100 was based on a single win. The new results use the same 12 attempts. Across Floors 81–100, five heroes averaged 8:15 on 79 wins in 88 attempts. Eight heroes averaged 8:56 on 68 wins in 88 attempts.

For repeat farming, Floor 95 Legendary averaged 7.54 pieces per hour per hero in a party of five and 7.51 in a party of eight. Its drops are item level 111. Floor 100 Legendary offers level 116 drops but has more failed attempts. Floor 91 was particularly dangerous for eight heroes with no wins in four Legendary attempts. These are small samples, so individual bosses can be harder or easier with different builds.

### What changed

- Legendary on Floors 81–100 adds 28% enemy HP and 87.5% attack over Normal. The previous bonuses were 350% and 122.5%. The HP bonus tapers as the base encounters grow longer. The final boss also gets a smaller extra health increase for each hero beyond five.
- Starting at 7:30 outside corridors, enemies take progressively more damage. The bonus reaches 75% at 8:00 and grows faster in the last minute up to a cap of 18 times the original hit. Hits and damaging effects still have to land. Time alone never awards a win.
- Loot probabilities, rewards, hero builds and the party level rules stay the same.

### Repeat farming by difficulty

Times use minutes and seconds. Full run and Boss are means over wins. Boss starts when the boss wakes up. A dash means no wins. Gear/h and Legendary/h are expected personal items per hour, counting all time lost to defeats. Legendary items are included in Gear/h and may be regular gear or relics.

| Floor | Difficulty | Party | Wins | Full run | Boss | Gear/h | Legendary/h |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | Normal | 5 | 4/4 | 2:24 | 1:58 | 23.28 | 0.147 |
| 50 | Normal | 8 | 4/4 | 3:39 | 3:12 | 15.29 | 0.097 |
| 50 | Hard | 5 | 4/4 | 2:43 | 2:17 | 20.68 | 0.206 |
| 50 | Hard | 8 | 4/4 | 4:01 | 3:33 | 14.03 | 0.140 |
| 50 | Nightmare | 5 | 4/4 | 3:02 | 2:35 | 18.74 | 0.298 |
| 50 | Nightmare | 8 | 4/4 | 4:35 | 4:06 | 12.40 | 0.197 |
| 50 | Abyssal | 5 | 4/4 | 3:32 | 3:01 | 16.39 | 0.395 |
| 50 | Abyssal | 8 | 4/4 | 5:24 | 4:51 | 10.72 | 0.258 |
| 50 | Legendary | 5 | 4/4 | 4:19 | 3:44 | 13.66 | 0.478 |
| 50 | Legendary | 8 | 4/4 | 6:43 | 6:05 | 8.79 | 0.308 |
| 75 | Normal | 5 | 4/4 | 3:26 | 2:59 | 19.75 | 0.120 |
| 75 | Normal | 8 | 4/4 | 4:19 | 3:51 | 15.70 | 0.096 |
| 75 | Hard | 5 | 4/4 | 3:53 | 3:25 | 17.58 | 0.169 |
| 75 | Hard | 8 | 4/4 | 4:51 | 4:20 | 14.09 | 0.136 |
| 75 | Nightmare | 5 | 4/4 | 4:19 | 3:48 | 15.93 | 0.246 |
| 75 | Nightmare | 8 | 4/4 | 5:32 | 4:59 | 12.45 | 0.192 |
| 75 | Abyssal | 5 | 4/4 | 5:01 | 4:28 | 13.90 | 0.325 |
| 75 | Abyssal | 8 | 4/4 | 7:07 | 6:31 | 9.82 | 0.229 |
| 75 | Legendary | 5 | 4/4 | 5:55 | 5:16 | 12.01 | 0.410 |
| 75 | Legendary | 8 | 4/4 | 8:49 | 8:10 | 8.05 | 0.275 |
| 81 | Normal | 5 | 4/4 | 6:30 | 5:29 | 9.51 | 0.059 |
| 81 | Normal | 8 | 4/4 | 6:55 | 5:59 | 8.94 | 0.055 |
| 81 | Hard | 5 | 4/4 | 6:44 | 5:42 | 9.26 | 0.091 |
| 81 | Hard | 8 | 4/4 | 7:14 | 6:14 | 8.60 | 0.084 |
| 81 | Nightmare | 5 | 4/4 | 6:57 | 5:55 | 9.05 | 0.142 |
| 81 | Nightmare | 8 | 4/4 | 7:36 | 6:33 | 8.27 | 0.129 |
| 81 | Abyssal | 5 | 4/4 | 7:31 | 6:23 | 8.49 | 0.201 |
| 81 | Abyssal | 8 | 4/4 | 8:07 | 7:02 | 7.86 | 0.186 |
| 81 | Legendary | 5 | 4/4 | 7:55 | 6:45 | 8.21 | 0.283 |
| 81 | Legendary | 8 | 4/4 | 8:35 | 7:28 | 7.58 | 0.262 |
| 90 | Normal | 5 | 4/4 | 7:09 | 6:02 | 8.64 | 0.053 |
| 90 | Normal | 8 | 4/4 | 7:11 | 6:08 | 8.61 | 0.053 |
| 90 | Hard | 5 | 4/4 | 7:34 | 6:23 | 8.24 | 0.081 |
| 90 | Hard | 8 | 4/4 | 7:30 | 6:27 | 8.30 | 0.081 |
| 90 | Nightmare | 5 | 4/4 | 7:45 | 6:32 | 8.12 | 0.127 |
| 90 | Nightmare | 8 | 4/4 | 7:51 | 6:44 | 8.01 | 0.125 |
| 90 | Abyssal | 5 | 4/4 | 8:13 | 6:59 | 7.77 | 0.184 |
| 90 | Abyssal | 8 | 4/4 | 8:20 | 7:12 | 7.66 | 0.181 |
| 90 | Legendary | 5 | 4/4 | 8:39 | 7:23 | 7.52 | 0.259 |
| 90 | Legendary | 8 | 4/4 | 8:46 | 7:38 | 7.42 | 0.256 |
| 95 | Normal | 5 | 4/4 | 7:08 | 6:08 | 8.66 | 0.054 |
| 95 | Normal | 8 | 4/4 | 7:20 | 6:26 | 8.43 | 0.052 |
| 95 | Hard | 5 | 4/4 | 7:21 | 6:21 | 8.48 | 0.083 |
| 95 | Hard | 8 | 4/4 | 7:34 | 6:38 | 8.23 | 0.081 |
| 95 | Nightmare | 5 | 4/4 | 7:46 | 6:43 | 8.09 | 0.127 |
| 95 | Nightmare | 8 | 4/4 | 7:55 | 6:58 | 7.94 | 0.124 |
| 95 | Abyssal | 5 | 4/4 | 8:25 | 7:18 | 7.59 | 0.180 |
| 95 | Abyssal | 8 | 4/4 | 8:19 | 7:23 | 7.68 | 0.182 |
| 95 | Legendary | 5 | 4/4 | 8:37 | 7:28 | 7.54 | 0.260 |
| 95 | Legendary | 8 | 4/4 | 8:40 | 7:40 | 7.51 | 0.259 |
| 100 | Normal | 5 | 4/4 | 6:11 | 5:59 | 8.05 | 0.052 |
| 100 | Normal | 8 | 4/4 | 6:02 | 5:50 | 8.25 | 0.053 |
| 100 | Hard | 5 | 4/4 | 6:20 | 6:08 | 7.93 | 0.081 |
| 100 | Hard | 8 | 4/4 | 6:21 | 6:08 | 7.92 | 0.081 |
| 100 | Nightmare | 5 | 4/4 | 6:40 | 6:27 | 7.63 | 0.124 |
| 100 | Nightmare | 8 | 4/4 | 7:07 | 6:55 | 7.14 | 0.116 |
| 100 | Abyssal | 5 | 4/4 | 7:29 | 7:17 | 6.92 | 0.170 |
| 100 | Abyssal | 8 | 3/4 | 7:56 | 7:44 | 4.78 | 0.117 |
| 100 | Legendary | 5 | 10/12 | 8:21 | 8:08 | 5.48 | 0.195 |
| 100 | Legendary | 8 | 9/12 | 9:21 | 9:08 | 4.52 | 0.161 |

### Remaining Legendary floors from 81 to 100

| Floor | Difficulty | Party | Wins | Full run | Boss | Gear/h | Legendary/h |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 82 | Legendary | 5 | 4/4 | 8:03 | 6:47 | 8.08 | 0.279 |
| 82 | Legendary | 8 | 4/4 | 8:41 | 7:32 | 7.49 | 0.258 |
| 83 | Legendary | 5 | 3/4 | 8:12 | 7:01 | 6.25 | 0.216 |
| 83 | Legendary | 8 | 1/4 | 9:07 | 7:56 | 2.27 | 0.078 |
| 84 | Legendary | 5 | 4/4 | 8:17 | 7:05 | 7.86 | 0.271 |
| 84 | Legendary | 8 | 4/4 | 8:47 | 7:35 | 7.41 | 0.256 |
| 85 | Legendary | 5 | 4/4 | 8:27 | 7:16 | 7.69 | 0.266 |
| 85 | Legendary | 8 | 4/4 | 8:45 | 7:40 | 7.43 | 0.257 |
| 86 | Legendary | 5 | 4/4 | 7:36 | 6:32 | 8.56 | 0.296 |
| 86 | Legendary | 8 | 2/4 | 9:17 | 8:09 | 4.69 | 0.162 |
| 87 | Legendary | 5 | 4/4 | 8:01 | 6:53 | 8.12 | 0.280 |
| 87 | Legendary | 8 | 4/4 | 8:46 | 7:40 | 7.42 | 0.256 |
| 88 | Legendary | 5 | 4/4 | 8:09 | 6:59 | 7.97 | 0.275 |
| 88 | Legendary | 8 | 2/4 | 9:34 | 8:29 | 3.76 | 0.130 |
| 89 | Legendary | 5 | 4/4 | 7:38 | 6:33 | 8.51 | 0.294 |
| 89 | Legendary | 8 | 4/4 | 8:39 | 7:40 | 7.52 | 0.260 |
| 91 | Legendary | 5 | 3/4 | 8:02 | 6:54 | 6.40 | 0.221 |
| 91 | Legendary | 8 | 0/4 | — | — | 0.00 | 0.000 |
| 92 | Legendary | 5 | 3/4 | 8:39 | 7:21 | 6.18 | 0.213 |
| 92 | Legendary | 8 | 2/4 | 9:29 | 8:11 | 4.29 | 0.148 |
| 93 | Legendary | 5 | 3/4 | 8:04 | 6:53 | 6.34 | 0.219 |
| 93 | Legendary | 8 | 4/4 | 8:54 | 7:49 | 7.31 | 0.252 |
| 94 | Legendary | 5 | 4/4 | 8:01 | 6:48 | 8.12 | 0.280 |
| 94 | Legendary | 8 | 4/4 | 8:49 | 7:37 | 7.38 | 0.255 |
| 96 | Legendary | 5 | 4/4 | 8:42 | 7:24 | 7.48 | 0.258 |
| 96 | Legendary | 8 | 4/4 | 8:56 | 7:47 | 7.28 | 0.251 |
| 97 | Legendary | 5 | 4/4 | 8:43 | 7:31 | 7.47 | 0.258 |
| 97 | Legendary | 8 | 4/4 | 8:59 | 7:56 | 7.24 | 0.250 |
| 98 | Legendary | 5 | 1/4 | 8:33 | 7:17 | 2.23 | 0.077 |
| 98 | Legendary | 8 | 1/4 | 9:26 | 8:17 | 2.67 | 0.092 |
| 99 | Legendary | 5 | 4/4 | 8:23 | 7:03 | 7.76 | 0.268 |
| 99 | Legendary | 8 | 3/4 | 8:58 | 7:43 | 5.39 | 0.186 |

### Legendary sweep of Floors 1–80

Each cell gives wins/attempts and mean clear time. The recommended party grows by one hero every 20 floors. This sweep uses level 100 farming builds throughout. It does not measure the speed of a first climb.

| Floor | Recommended | Five | Eight |
| ---: | ---: | ---: | ---: |
| 1 | 1/1 · 1:58 | 1/1 · 2:36 | 1/1 · 4:40 |
| 2 | 1/1 · 1:44 | 1/1 · 3:09 | 1/1 · 5:24 |
| 3 | 1/1 · 1:50 | 1/1 · 3:09 | 1/1 · 5:52 |
| 4 | 1/1 · 1:33 | 1/1 · 3:01 | 1/1 · 4:47 |
| 5 | 1/1 · 2:19 | 1/1 · 3:15 | 1/1 · 5:26 |
| 6 | 1/1 · 2:32 | 1/1 · 3:01 | 1/1 · 5:00 |
| 7 | 1/1 · 2:53 | 1/1 · 2:54 | 1/1 · 5:07 |
| 8 | 1/1 · 2:16 | 1/1 · 3:03 | 1/1 · 5:15 |
| 9 | 1/1 · 2:35 | 1/1 · 3:05 | 1/1 · 4:52 |
| 10 | 1/1 · 2:12 | 1/1 · 2:51 | 1/1 · 4:07 |
| 11 | 1/1 · 2:36 | 1/1 · 3:18 | 1/1 · 4:53 |
| 12 | 1/1 · 2:35 | 1/1 · 3:02 | 1/1 · 4:23 |
| 13 | 1/1 · 4:03 | 1/1 · 3:24 | 1/1 · 5:09 |
| 14 | 1/1 · 3:15 | 1/1 · 3:37 | 1/1 · 5:22 |
| 15 | 1/1 · 3:19 | 1/1 · 3:45 | 1/1 · 4:57 |
| 16 | 1/1 · 2:41 | 1/1 · 3:20 | 1/1 · 4:22 |
| 17 | 1/1 · 3:47 | 1/1 · 3:22 | 1/1 · 4:40 |
| 18 | 1/1 · 3:30 | 1/1 · 3:26 | 1/1 · 4:59 |
| 19 | 1/1 · 4:43 | 1/1 · 3:30 | 1/1 · 5:25 |
| 20 | 1/1 · 2:10 | 1/1 · 2:47 | 1/1 · 5:21 |
| 21 | 1/1 · 3:51 | 1/1 · 3:42 | 1/1 · 5:00 |
| 22 | 1/1 · 3:34 | 1/1 · 3:53 | 1/1 · 5:19 |
| 23 | 1/1 · 3:23 | 1/1 · 3:36 | 1/1 · 5:21 |
| 24 | 1/1 · 3:48 | 1/1 · 3:59 | 1/1 · 5:40 |
| 25 | 1/1 · 3:52 | 1/1 · 3:47 | 1/1 · 5:46 |
| 26 | 1/1 · 3:30 | 1/1 · 4:20 | 1/1 · 6:07 |
| 27 | 1/1 · 3:58 | 1/1 · 4:19 | 1/1 · 6:31 |
| 28 | 1/1 · 3:49 | 1/1 · 4:09 | 1/1 · 5:26 |
| 29 | 1/1 · 4:33 | 1/1 · 4:24 | 1/1 · 5:54 |
| 30 | 1/1 · 3:38 | 1/1 · 3:43 | 1/1 · 6:17 |
| 31 | 1/1 · 3:54 | 1/1 · 4:01 | 1/1 · 5:56 |
| 32 | 1/1 · 4:31 | 1/1 · 4:07 | 1/1 · 6:41 |
| 33 | 1/1 · 4:12 | 1/1 · 4:02 | 1/1 · 5:38 |
| 34 | 1/1 · 3:58 | 1/1 · 4:31 | 1/1 · 6:05 |
| 35 | 1/1 · 3:28 | 1/1 · 3:47 | 1/1 · 5:16 |
| 36 | 1/1 · 4:22 | 1/1 · 4:15 | 1/1 · 5:56 |
| 37 | 1/1 · 3:54 | 1/1 · 3:52 | 1/1 · 5:04 |
| 38 | 1/1 · 4:13 | 1/1 · 4:34 | 1/1 · 6:20 |
| 39 | 1/1 · 4:17 | 1/1 · 4:30 | 1/1 · 6:08 |
| 40 | 1/1 · 3:17 | 1/1 · 4:23 | 1/1 · 6:39 |
| 41 | 1/1 · 3:57 | 1/1 · 4:41 | 1/1 · 5:51 |
| 42 | 1/1 · 3:47 | 1/1 · 4:20 | 1/1 · 5:37 |
| 43 | 1/1 · 3:56 | 1/1 · 3:51 | 1/1 · 5:31 |
| 44 | 1/1 · 3:59 | 1/1 · 4:00 | 1/1 · 5:41 |
| 45 | 1/1 · 3:57 | 1/1 · 4:01 | 1/1 · 5:25 |
| 46 | 1/1 · 4:29 | 1/1 · 4:40 | 1/1 · 5:33 |
| 47 | 1/1 · 4:03 | 1/1 · 4:43 | 1/1 · 6:38 |
| 48 | 1/1 · 4:03 | 1/1 · 4:07 | 1/1 · 5:37 |
| 49 | 1/1 · 4:38 | 1/1 · 4:43 | 1/1 · 6:13 |
| 50 | 1/1 · 4:09 | 4/4 · 4:19 | 4/4 · 6:43 |
| 51 | 1/1 · 4:35 | 1/1 · 4:38 | 1/1 · 6:08 |
| 52 | 1/1 · 3:54 | 1/1 · 4:17 | 1/1 · 5:49 |
| 53 | 1/1 · 4:30 | 1/1 · 4:48 | 1/1 · 5:25 |
| 54 | 1/1 · 4:20 | 1/1 · 4:31 | 1/1 · 5:47 |
| 55 | 1/1 · 5:02 | 1/1 · 5:13 | 1/1 · 6:14 |
| 56 | 1/1 · 4:35 | 1/1 · 4:28 | 1/1 · 6:16 |
| 57 | 1/1 · 5:12 | 1/1 · 4:53 | 1/1 · 5:49 |
| 58 | 1/1 · 5:27 | 1/1 · 5:29 | 1/1 · 5:51 |
| 59 | 1/1 · 4:36 | 1/1 · 5:14 | 1/1 · 6:16 |
| 60 | 1/1 · 4:43 | 1/1 · 4:52 | 1/1 · 5:53 |
| 61 | 1/1 · 4:08 | 1/1 · 4:34 | 1/1 · 5:42 |
| 62 | 1/1 · 4:40 | 1/1 · 5:12 | 1/1 · 6:27 |
| 63 | 1/1 · 5:05 | 1/1 · 5:46 | 1/1 · 6:17 |
| 64 | 1/1 · 4:30 | 1/1 · 4:50 | 1/1 · 5:31 |
| 65 | 1/1 · 4:55 | 1/1 · 5:30 | 1/1 · 6:04 |
| 66 | 1/1 · 4:32 | 1/1 · 5:04 | 1/1 · 6:02 |
| 67 | 1/1 · 4:33 | 1/1 · 4:56 | 1/1 · 5:52 |
| 68 | 1/1 · 4:46 | 1/1 · 5:07 | 1/1 · 6:21 |
| 69 | 1/1 · 5:01 | 1/1 · 5:40 | 1/1 · 6:11 |
| 70 | 1/1 · 6:18 | 1/1 · 6:23 | 1/1 · 5:57 |
| 71 | 1/1 · 5:47 | 1/1 · 6:16 | 1/1 · 7:05 |
| 72 | 1/1 · 6:00 | 1/1 · 6:15 | 1/1 · 7:11 |
| 73 | 1/1 · 5:15 | 1/1 · 5:53 | 0/1 · — |
| 74 | 1/1 · 5:44 | 1/1 · 6:04 | 1/1 · 6:47 |
| 75 | 1/1 · 6:59 | 4/4 · 5:55 | 4/4 · 8:49 |
| 76 | 1/1 · 6:15 | 1/1 · 6:46 | 1/1 · 6:34 |
| 77 | 1/1 · 6:17 | 1/1 · 7:00 | 1/1 · 7:15 |
| 78 | 1/1 · 6:32 | 1/1 · 6:16 | 1/1 · 6:53 |
| 79 | 1/1 · 5:56 | 1/1 · 6:02 | 1/1 · 8:22 |
| 80 | 1/1 · 7:19 | 4/4 · 6:54 | 4/4 · 7:32 |

### Method and reproduction

- The 30 Hz server simulation uses skilled players with generated level 100 gear from Normal progression. Four lineups rotate in order. Each party takes the first members of its lineup, starting with a tank and adding a healer at size two. Every hero starts with three health and three mana draughts. Builds can use combos.
- Each gate allows 4.5 seconds of estimated movement alongside real combat and stair transitions. Players prioritize the crown, sword and heart in order. The simulation starts a fresh run after a loss. It excludes the lobby, restocking and boss-only retries. The safety stop at 60 minutes was never reached.
- The calculation applies actual ordinary and relic odds, participation eligibility and the optional crown roll. It excludes first-clear gifts. For example, Legendary difficulty above Floor 49 gives a 3.142% chance of a Legendary item per eligible win before the crown bonus.
- The commands below run the same groups from the repository root. Rows that overlap use the same seeds. Keep each distinct floor, difficulty, party size and seed once, using the largest run count listed for that group. The script prints the longest successful run rounded up to whole seconds and the count of clears over 600 seconds.

```sh
node server/scripts/farming.mjs 1 1-80 legendary 5,8 skilled
node server/scripts/farming.mjs 1 1-20 legendary 1 skilled
node server/scripts/farming.mjs 1 21-40 legendary 2 skilled
node server/scripts/farming.mjs 1 41-60 legendary 3 skilled
node server/scripts/farming.mjs 1 61-80 legendary 4 skilled
node server/scripts/farming.mjs 4 50,75,80-100 legendary 5,8 skilled
node server/scripts/farming.mjs 4 50,75,81,90,95,100 normal,hard,nightmare,abyssal 5,8 skilled
node server/scripts/farming.mjs 12 100 legendary 5,8 skilled
```
