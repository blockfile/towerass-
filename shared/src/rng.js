/** Small seeded generator (mulberry32). The whole state is one uint32, so a battle can persist it. */
export class Rng {
  constructor(state) {
    this.state = state >>> 0;
  }
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(min, max) {
    return min + (max - min) * this.next();
  }
  /** Integer in [min, max], both included. */
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  chance(p) {
    return this.next() < p;
  }
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }
  /** Pick from [{weight, ...}] in proportion to weight. */
  weighted(list) {
    const total = list.reduce((sum, e) => sum + e.weight, 0);
    let roll = this.next() * total;
    for (const e of list) {
      roll -= e.weight;
      if (roll < 0) return e;
    }
    return list[list.length - 1];
  }
}
