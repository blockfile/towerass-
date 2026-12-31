/**
 * A stand-in for game/fight.js with the same surface. Nothing happens by itself: a cast with one of these names
 * makes it happen, so a test decides when a fight is won, lost or broken.
 *   win, lose, hit, boom (step throws), snap (snapshot throws), bad (input throws)
 */
export class FakeFight {
  constructor({ floorId, difficultyId, heroes, seed }) {
    if (heroes.some((h) => h.name.startsWith('Cursed'))) throw new Error('cannot build this fight');
    Object.assign(this, { floorId, difficultyId, seed, now: 0, steps: 0, inputs: 0, result: null, order: null, events: [] });
    this.heroes = new Map(heroes.map((h) => [h.characterId, { ...h, x: 0, z: 0, alive: true, online: true, used: { health: 0, mana: 0, fullMana: 0 } }]));
  }
  input(id, msg) {
    this.inputs += 1;
    const h = this.heroes.get(id);
    if (msg.t === 'in') Object.assign(h, { x: msg.x, z: msg.z });
    if (msg.t === 'potion' && h.used[msg.id] < h.potions[msg.id]) h.used[msg.id] += 1;
    if (msg.t !== 'cast') return;
    if (msg.skill === 'bad') throw new Error('bad input');
    if (msg.skill === 'hit') this.events.push({ k: 'hit', by: id });
    else this.order = msg.skill;
  }
  step(now) {
    if (now <= this.now) throw new Error('time went backwards');
    this.now = now;
    this.steps += 1;
    if (this.order === 'boom') throw new Error('boom');
    if (this.order === 'win' || this.order === 'lose') this.end(this.order === 'win');
    return this.events.splice(0);
  }
  snapshot() {
    if (this.order === 'snap') throw new Error('snap');
    return [...this.heroes.values()].map((h) => ({ id: h.characterId, x: h.x, z: h.z, alive: h.alive, online: h.online }));
  }
  view(id) {
    return { you: id, floorId: this.floorId, steps: this.steps, units: this.snapshot(), stats: this.heroes.get(id).stats, look: this.heroes.get(id).look };
  }
  setOnline(id, online) {
    this.heroes.get(id).online = online;
  }
  forfeit(id) {
    this.heroes.get(id).alive = false;
    if (![...this.heroes.values()].some((h) => h.alive)) this.end(false);
  }
  heroOutcome(id) {
    return { won: false, progress: 0.5, duration: this.now, hero: this.entry(this.heroes.get(id)), team: [] };
  }
  entry(h) {
    return {
      characterId: h.characterId, alive: h.alive, potionsUsed: { ...h.used }, performance: { score: 80, grade: 'A' },
      skill: { reactionMs: 300, samples: 4, bestReactionMs: 210.4, perfectDodges: 2, dodges: 5, parries: 1, hits: 1 }, tally: { damage: 100, healing: 0, taken: 10 },
    };
  }
  end(won) {
    this.result ??= { won, progress: won ? 1 : 0.5, duration: this.now, heroes: [...this.heroes.values()].map((h) => this.entry(h)) };
  }
}

/** An engine that can only tell the outcome when the fight is over. */
export class LateFight extends FakeFight {
  heroOutcome = undefined;
}

/** Fixed rewards, so that tests can count them. */
export const fakeRoll = ({ won, firstClear }) => ({
  exp: won ? 50 : 10, gold: won ? 100 : 20, materials: won ? { ember: 3 } : {}, items: [], reducedBy: 0, firstClearBonus: firstClear ? { gold: 0 } : null,
});
