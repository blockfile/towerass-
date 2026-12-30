import { SUPERIOR } from './superior.js';

// Each listed Job level grants one point in that stat. The first 24 stay with
// the class. Only the last 20 change when switching superior jobs.
const levels = {
  monk: {
    str: [2, 6, 11, 15, 20, 25, 31, 38], int: [3, 10, 16, 23, 30, 40],
    vit: [5, 13, 21, 28, 36], agi: [8, 18, 33], dex: [26, 35],
  },
  champion: {
    str: [41, 44, 47, 50, 55, 58, 64, 70], int: [42, 45, 49, 53, 59, 62, 67],
    dex: [52, 61, 68], agi: [56, 65],
  },
  ironheart: {
    vit: [41, 44, 47, 50, 53, 55, 58, 61, 64, 67, 70],
    str: [42, 52, 56, 62, 68], int: [45, 59], dex: [49, 65],
  },
  warrior: {
    vit: [2, 6, 11, 13, 18, 23, 26, 30, 35, 40],
    str: [3, 10, 15, 20, 28, 31, 38],
    dex: [5, 16, 25, 36],
    agi: [8, 21, 33],
  },
  holdfast: {
    vit: [41, 44, 47, 50, 53, 55, 58, 61, 64, 67, 70],
    dex: [42, 52, 56, 62, 68],
    str: [45, 59],
    agi: [49, 65],
  },
  reaver: {
    str: [41, 46, 49, 52, 55, 60, 63, 66, 70],
    agi: [43, 47, 50, 57, 61, 64, 69],
    dex: [44, 58, 67],
    vit: [53],
  },

  assassin: {
    agi: [2, 9, 16, 19, 24, 29, 34, 40],
    str: [4, 11, 17, 26, 32, 39],
    dex: [6, 12, 21, 27, 35],
    luk: [7, 14, 22, 31, 37],
  },
  duskwalker: {
    agi: [41, 47, 50, 55, 61, 64, 70],
    luk: [43, 49, 53, 58, 62, 68],
    str: [44, 52, 59, 67],
    dex: [46, 56, 65],
  },
  plaguewright: {
    dex: [41, 47, 52, 55, 60, 66, 70],
    int: [43, 49, 54, 58, 63, 69],
    agi: [44, 57, 67],
    str: [46, 61],
    luk: [51, 64],
  },

  archer: {
    dex: [2, 7, 12, 17, 21, 25, 30, 34, 40],
    agi: [4, 11, 16, 22, 27, 32, 39],
    luk: [6, 14, 24, 29, 37],
    vit: [9, 19, 35],
  },
  sharpshooter: {
    dex: [41, 46, 49, 52, 55, 58, 62, 66, 70],
    luk: [43, 47, 50, 56, 61, 64, 69],
    agi: [44, 53, 59, 67],
  },
  ranger: {
    agi: [41, 46, 51, 54, 58, 61, 66, 70],
    dex: [43, 48, 52, 55, 60, 64, 69],
    vit: [45, 57, 67],
    luk: [49, 63],
  },

  necromancer: {
    int: [2, 5, 10, 14, 18, 22, 28, 32, 36, 40],
    dex: [4, 12, 17, 24, 30, 39],
    vit: [7, 15, 21, 26, 34],
    luk: [9, 20, 37],
  },
  lich: {
    int: [41, 44, 48, 51, 54, 59, 62, 66, 70],
    dex: [43, 46, 52, 56, 60, 65, 68],
    vit: [45, 58],
    luk: [50, 64],
  },
  harbinger: {
    int: [41, 45, 49, 53, 57, 61, 66, 70],
    vit: [43, 47, 51, 55, 59, 64, 69],
    dex: [44, 54, 62, 67],
    luk: [50],
  },

  mage: {
    int: [2, 6, 11, 14, 17, 20, 25, 29, 30, 35, 40],
    dex: [4, 12, 15, 22, 27, 32, 39],
    agi: [7, 19, 34],
    vit: [9, 24, 37],
  },
  stormcaller: {
    int: [41, 44, 49, 50, 53, 58, 61, 63, 67, 70],
    dex: [43, 47, 52, 55, 60, 64, 69],
    luk: [46, 56, 66],
  },
  winterwright: {
    int: [41, 45, 50, 54, 56, 60, 65, 70],
    agi: [42, 47, 53, 57, 62, 68],
    vit: [44, 51, 59, 67],
    dex: [48, 63],
  },

  cleric: {
    int: [2, 7, 10, 15, 19, 24, 27, 30, 35, 40],
    vit: [4, 12, 17, 25, 32, 39],
    dex: [5, 14, 20, 29, 37],
    str: [9, 22, 34],
  },
  wellkeeper: {
    int: [41, 46, 47, 52, 54, 58, 60, 64, 66, 70],
    dex: [43, 49, 55, 61, 67],
    vit: [44, 50, 57, 63, 69],
  },
  dawnhammer: {
    str: [41, 45, 48, 53, 57, 62, 65, 70],
    int: [42, 47, 50, 54, 61, 64, 68],
    vit: [44, 51, 59, 67],
    dex: [56],
  },

  bard: {
    int: [2, 9, 14, 19, 24, 29, 33, 40],
    dex: [4, 10, 15, 20, 27, 32, 38],
    luk: [5, 12, 22, 30, 37],
    agi: [7, 17, 25, 35],
  },
  warsinger: {
    dex: [41, 46, 51, 55, 57, 61, 66, 70],
    agi: [43, 48, 54, 58, 63, 69],
    int: [44, 52, 60, 67],
    vit: [49, 64],
  },
  gravesinger: {
    int: [41, 45, 48, 51, 55, 59, 62, 65, 70],
    luk: [42, 47, 50, 56, 61, 64, 68],
    dex: [44, 58, 67],
    agi: [53],
  },
};

function milestones(id) {
  return Object.entries(levels[id])
    .flatMap(([stat, ranks]) => ranks.map(level => Object.freeze({ level, stat })))
    .sort((a, b) => a.level - b.level);
}

// Compile once. Both the reward preview and combat builds use the same timeline.
const paths = new Map();
for (const { id, classId } of Object.values(SUPERIOR)) {
  if (!paths.has(classId)) paths.set(classId, Object.freeze(milestones(classId)));
  paths.set(id, Object.freeze([...paths.get(classId), ...milestones(id)]));
}

export function jobMilestones(classId, job) {
  return paths.get(SUPERIOR[job]?.classId === classId ? job : classId) ?? [];
}
