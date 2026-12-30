import { r2 } from './measure.js';

const missions = {
  signal: { kind: 'brazier', label: 'Light', prize: 'beacons', hint: 'Light both braziers within 14s to weaken the boss by 4% HP.' },
  salvage: { kind: 'chest', label: 'Recover', prize: 'salvage', hint: 'Open both chests for 25% more embers on victory.' },
  accord: { kind: 'crystal', label: 'Tune', prize: 'resonance', hint: 'Hold both crystals together for 2s to earn 15% more gold.' },
  choice: { kind: 'shrine', label: 'Offer', hint: 'Choose one blessing. Gather a majority at a shrine for 1.5s.' },
  vigil: { kind: 'torch', label: 'Remember', prize: 'vigil', hint: 'Light any three memorials to weaken the final boss by 4% HP.' },
};
const prizeText = {
  beacons: 'Beacons lit · Boss HP −4%', vigil: 'Vigil complete · Boss HP −4%',
  resonance: 'Crystal harmony · +15% gold', salvage: 'Recovered ore · +25% embers',
};
const picks = ['signal', 'choice', 'salvage', 'accord'];

/** Optional landmarks are part of the walk. They never block the route vote or the stairs. */
export function tickExpedition(f, dt) {
  f.expeditionView = null;
  const { sites, crossing } = f.lab;
  if (f.stage !== 'way' || f.shut || f.puzzle || !sites?.length || sites[0].leg !== f.picks.length) return;
  // Keep the tutorial and summit familiar. Every other crossing cycles through
  // four challenges with the same UTC day that seeded the party's map.
  const task = f.floorId === 100 ? 'vigil' : f.floorId === 1 ? 'signal' :
    picks[(f.lab.day + f.floorId - 1 + Math.floor(f.floorId / 6)) % picks.length];
  const q = f.expedition ??= { found: new Set(), work: sites.map(() => 0) };
  if (q.done) return;
  const people = f.standing().filter(h => h.online);
  const mission = missions[task];
  const tandem = task === 'accord' && people.length > 1;
  const choice = task === 'choice';
  const count = task === 'vigil' ? 3 : choice ? 1 : 2;
  const duration = choice ? 1.5 : task === 'accord' ? 2 : task === 'salvage' ? 1 : .35;
  if (q.until && f.now >= q.until) {
    q.found.clear();
    q.work.fill(0);
    q.until = null;
  }
  const near = sites.map(p => people.filter(h => Math.hypot(h.x - p.x, h.z - p.z) <= 1.75).length);
  // A solo crystal stays lit, including if a friend reconnects midway.
  const linked = near.every((n, i) => n || q.found.has(i));
  for (let i = 0; i < sites.length; i++) {
    if (q.found.has(i)) continue;
    const active = choice ? near[i] > people.length / 2 : tandem ? linked : near[i] > 0;
    q.work[i] = active ? q.work[i] + dt : 0;
    if (q.work[i] + 1e-8 < duration) continue;
    q.found.add(i);
    if (task === 'signal') q.until = f.now + 14;
    if (q.found.size >= count) {
      q.done = true;
      const prize = choice ? (i ? 'resonance' : 'beacons') : mission.prize;
      if (prize === 'beacons' || prize === 'vigil') f.sealsBroken += 2;
      f.findBonus(prize, prizeText[prize]);
      return;
    }
  }
  const markers = [];
  sites.forEach(({ x, z }, i) => {
    if (q.found.has(i)) return;
    const label = choice ? (i ? '+15% gold' : '−4% boss HP') :
      tandem ? (near[i] ? 'Hold' : 'Crystal') + (i ? ' B' : ' A') : mission.label;
    markers.push({ id: 'site' + i, site: i, kind: choice && i ? 'vault' : mission.kind,
      label, x: r2(x), z: r2(z), r: 1.75, fill: Math.floor(q.work[i] / duration * 10) / 10 });
  });
  const hint = task === 'accord' && !tandem ? 'Tune each crystal for 2s to earn 15% more gold.' :
    choice && people.length === 1 ? 'Stand at one shrine for 1.5s to choose your blessing.' : mission.hint;
  const progress = choice ? 'Choose one' : q.found.size + '/' + count + (q.until ? ' · ' + Math.ceil(q.until - f.now) + 's' : '');
  f.expeditionView = { title: crossing, hint, progress, markers, optional: true, chooseSite: choice || tandem };
}
