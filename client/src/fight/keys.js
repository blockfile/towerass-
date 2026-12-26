/** The pictures on a hero's keys. Pages that lead to a fight load them ahead, so that they are there when it starts. */
import { useEffect } from 'react';
import { CLASSES } from '@ascension/shared';
import { loadArt, skillArt, thingArt } from '../art/index.js';

export const keySkills = ({ classId, slots }) => [CLASSES[classId].basic, ...slots];
export const loadKeys = (c) => loadArt([...[...keySkills(c), 'parry', 'dodge'].map(skillArt), thingArt('health'), thingArt('mana')]);
export const useKeysAhead = (c) => {
  useEffect(() => {
    loadKeys(c);
  }, [c]);
};
