import { secondaryBonus } from './cards.js';
import { MAX_CAST_GEAR } from './skills.js';
import { BUFFS } from './buffs.js';
import { VARIANT_HUNTS } from './discoveries.js';

const variantCards = Object.values(VARIANT_HUNTS);

export function applyCardStats(s, attrs, c) {
  s.hp *= 1 + (c.cisternHeart ?? 0) / 100;
  s.def *= 1 + (c.sandcastle ?? 0) / 100;
  s.critDmg += c.sergeantVane ?? 0;
  s.cooldown = Math.min(.2, s.cooldown + ((c.bellringer ?? 0) + (c.devourHour ?? 0)) / 100);
  s.castSpeed = Math.min(MAX_CAST_GEAR, s.castSpeed + ((c.lastLantern ?? 0) + secondaryBonus(c, 'gravity')) / 100);
  if (!attrs) return;
  for (const { id, stats } of variantCards) {
    if (c[id]) for (const key of stats) attrs[key] += c[id];
  }
  for (const k of Object.keys(attrs)) attrs[k] += c.polishingCloth ?? 0;
  attrs.str += (c.hungryTongs ?? 0) + (c.cavePainting ?? 0);
  attrs.vit += (c.puffedCourtier ?? 0) + (c.cavePainting ?? 0);
  attrs.agi += (c.moonMole ?? 0) + (c.lostDigit ?? 0) + (c.rabbitFoot ?? 0);
  attrs.int += c.ringOwl ?? 0;
  attrs.dex += (c.lostLookout ?? 0) + (c.twoStarDog ?? 0) + (c.lostDigit ?? 0);
  attrs.luk += (c.wishbone ?? 0) + (c.rabbitFoot ?? 0) + (c.clippedPenny ?? 0);
}

// Card changes are applied to a cast, never to the shared skill book. The
// client uses the same rules with the latest conditional bonuses from the room.
const buffs = new Set(Object.values(BUFFS).map(b => b.skill));
export function cardSkill(skill, c, pulse = {}) {
  if (!c || !skill) return skill;
  const { mana, kind, castTime, channel, aid = [], lent, id } = skill;
  const key = lent ?? id;
  let cut = pulse.cost ?? 0;
  if (castTime) cut += c.misblownSwan ?? 0;
  if (skill.element === 'fire') cut += c.wickWorm ?? 0;
  if (channel) cut += c.blottedPage ?? 0;
  if (kind === 'song') cut += c.chorusLine ?? 0;
  if (mana >= 30 && castTime) cut += c.foldedPlan ?? 0;
  if (!skill.power) cut += c.churchMouse ?? 0;
  if (kind !== 'song' && kind !== 'field' && aid.some(a => a.heal)) cut += c.sugarTongs ?? 0;
  if (key === 'twinShot') cut += c.littleDipper ?? 0;
  if (key === 'hymnOfValor') cut += c.bagpipeGoose ?? 0;
  if (key === 'ironResolve') cut += c.oathCandle ?? 0;
  if (key === 'spellweave') cut += c.unpairedBracket ?? 0;
  const recovery = (pulse.recovery ?? 0) + (buffs.has(key) ? c.stamper ?? 0 : 0) + (mana ? pulse.paidRecovery ?? 0 : 0);
  const s = { ...skill, baseMana: mana, mana: Math.round(mana * (100 - cut)) / 100, cd: skill.cd * (1 - recovery / 100) };
  if (kind === 'field' && s.power) s.r += c.cartographer ?? 0;
  if (kind === 'song') s.time += c.muffledDrum ?? 0;
  if (c.pettyRuler || c.feathered) s.aid = aid.map(a => {
    if (a.who !== 'ally' || !a.r || a.onHit) return a;
    return { ...a, r: a.r + (a.heal ? c.pettyRuler ?? 0 : a.grant?.length || a.shield ? c.feathered ?? 0 : 0) };
  });
  return s;
}
