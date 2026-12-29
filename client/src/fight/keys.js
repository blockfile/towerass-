/** The pictures on a hero's keys, and the weapon in the hero's hand. Pages that lead to a fight load them ahead, so that they are there when it starts. */
import { useEffect } from 'react';
import { CLASSES, SKILLS, boundOn } from '@ascension/shared';
import { loadArt, skillArt, thingArt } from '../art/index.js';
import { lookOf } from '../three/actor.js';
import { loadWeapons } from '../three/forge/load.js';

/** Under a thumb the keys are buttons in an arc around the attack. Centres from the right and bottom edge, then the size. */
export const ARC = [[107, 114, 54], [207, 38, 54], [194, 101, 54], [164, 169, 54], [102, 194, 54], [39, 202, 54], [224, 155, 54], [154, 229, 54]];
const ALL = ARC.map((_, i) => i);
/** The keys that hold a skill, then the empty ones: a fight counts skills in the order of their keys, without gaps. */
export const keyOrder = (slots) => [...ALL.filter((i) => slots[i]), ...ALL.filter((i) => !slots[i])];

export const keySkills = ({ classId, slots }) => [CLASSES[classId].basic, ...slots.filter(Boolean)];
export const loadKeys = (c) => Promise.all([
  loadArt(Object.values(boundOn(c.items.filter((i) => i.equipped))).map((b) => skillArt(b.id))),
  loadArt([...[...keySkills(c), 'parry', 'dodge'].map(id => skillArt(SKILLS[id]?.emblem ?? id)), thingArt('health'), thingArt('mana')]),
  loadWeapons([lookOf(c.items), ...(c.itemKeys ?? []).filter(k => k?.ids && !k.missing).map(k =>
    lookOf(c.items.filter(i => k.ids.includes(i.id)).map(i => ({ ...i, equipped: true }))))]),
]);
export const useKeysAhead = (c) => {
  useEffect(() => {
    loadKeys(c);
  }, [c]);
};
