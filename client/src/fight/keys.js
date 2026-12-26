/** The pictures on a hero's keys, and the weapon in the hero's hand. Pages that lead to a fight load them ahead, so that they are there when it starts. */
import { useEffect } from 'react';
import { CLASSES } from '@ascension/shared';
import { loadArt, skillArt, thingArt } from '../art/index.js';
import { lookOf } from '../three/actor.js';
import { loadWeapons } from '../three/forge/load.js';

export const keySkills = ({ classId, slots }) => [CLASSES[classId].basic, ...slots];
export const loadKeys = (c) => Promise.all([
  loadArt([...[...keySkills(c), 'parry', 'dodge'].map(skillArt), thingArt('health'), thingArt('mana')]),
  loadWeapons([lookOf(c.items)]),
]);
export const useKeysAhead = (c) => {
  useEffect(() => {
    loadKeys(c);
  }, [c]);
};
