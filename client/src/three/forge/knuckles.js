import { ITEM_TEMPLATES } from '@ascension/shared';
import { bit, fine } from './bits.js';
import { look } from './frame.js';
import { box, dodeca, octa, slab, torusOf } from './shapes.js';
import { S } from './stuff.js';

// Four finger plates, a wrapped wrist and a raised jewel. Keep the striking
// surface above the grip so the same mesh can follow either hand.
export function knuckles({ n, rank, base, metal, trim, stone, light }) {
  const tier = rank + 1;
  const spike = .1 + .045 * (n % 4) + .042 * tier;
  const cuff = .42 + .04 * (n % 5);
  const plate = [[-.59,.19],[-.51,-.32],[0,-cuff],[.51,-.32],[.59,.19],[.34,.34],[-.34,.34]];
  const at = (p, s, tag) => ({ p, s, tag });
  return [
    bit(dodeca(.56), base, at([0,0,0],[1.14,1,.79])),
    bit(box(1.05,.29,.7), base, { p:[0,-.53,0] }),
    bit(box(1.15,.1,.76), trim, { p:[0,-.65,0], tag:'trim' }),
    bit(slab(plate,.12,.024), metal, { p:[0,0,.35] }),
    bit(slab(plate,.06,.018), base, at([0,.01,.42],[.84,.84,1])),
    Array.from({length:4}, (_,i) => {
      const x = (i-1.5)*.315, y = .36 - .14*Math.abs(x);
      return [
        bit(dodeca(.21),metal,at([x,y,.08],[.83,1.23,1.27])),
        bit(octa(.13),i%2 ? trim : stone,at([x,y+.14,.15],[1,1+spike*3,1])),
        fine(() => bit(torusOf(.127,.019),trim,{p:[x,y,.28]})),
      ];
    }),
    bit(torusOf(.23,.042), trim, { p:[0,-.08,.49] }),
    bit(octa(.205),stone,at([0,-.08,.51],[1,1.16,.65])),
    Array.from({length:2+tier}, (_,i)=>bit(octa(.056),stone,{p:[(i-(1+tier)/2)*.16,-.55,.385]})),
    fine(() => [-1,1].map(side=>bit(octa(.08),trim, at([side*.4,-.08,.47],[1,1.85,1])))),
    look({ turn:[12+n%7*2,-24-n%4*4,-22+(n%5)*6+tier*5], rim:light, fill:.93 }),
  ];
}

const gems = [S.amber,S.amethyst,S.rose,S.emerald,S.aqua];
export default Object.fromEntries(Object.values(ITEM_TEMPLATES).filter(t => t.weapon === 'knuckles').map(t => {
  const n = (t.floor - 1) / 2;
  const stone = gems[n%5];
  return [t.id, () => knuckles({ n, rank:-1, base:S.iron, metal:[S.brass,S.steel,S.silver][n%3], trim:n%2 ? S.brass : S.silver, stone, light:stone.tip })];
}));
