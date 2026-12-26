/** What lies on a hero's six keys, and where. */
import { useEffect } from 'react';
import { CLASSES } from '@ascension/shared';
import { loadArt, skillArt, thingArt } from '../art/index.js';

/** Under a thumb the keys are buttons in an arc around the attack. Centres from the right and bottom edge, then the size. */
export const ARC = [[108, 108, 54], [207, 38, 54], [194, 101, 54], [158, 157, 54], [102, 194, 54], [39, 202, 54]];
const ALL = ARC.map((_, i) => i);
/** The keys that hold a skill, then the empty ones: a fight counts skills in the order of their keys, without gaps. */
export const keyOrder = (slots) => [...ALL.filter((i) => slots[i]), ...ALL.filter((i) => !slots[i])];

export const keySkills = ({ classId, slots }) => [CLASSES[classId].basic, ...slots.filter(Boolean)];
/** The pictures. Pages that lead to a fight load them ahead, so that they are there when it starts. */
export const loadKeys = (c) => loadArt([...[...keySkills(c), 'parry', 'dodge'].map(skillArt), thingArt('health'), thingArt('mana')]);
export const useKeysAhead = (c) => {
  useEffect(() => {
    loadKeys(c);
  }, [c]);
};
