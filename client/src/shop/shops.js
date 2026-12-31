import { TOWNSFOLK } from '@ascension/shared';

const merchant = (id) => TOWNSFOLK.find((folk) => folk.id === id);

export const SHOPS = {
  market: {
    merchant: merchant('trader'),
    buysGear: true,
    greeting: 'These came down from the Tower this morning. Looking for gear, or have something to sell?',
    choices: [['Buy gear', ''], ['List an item', '?tab=sell'], ['Your stall', '?tab=stall']],
  },
  forge: {
    merchant: merchant('smith'),
    buysGear: true,
    greeting: 'I can strengthen your gear, fit cards or enchant a weapon. I also sell elemental arrows for Archers.',
    choices: [['Enhance gear', ''], ['Card sockets', '?tab=sockets'], ['Enchant weapon', '?tab=enchant']],
  },
  still: {
    merchant: merchant('brewer'),
    greeting: 'Red for wounds, blue for mana. The purple one fills your whole mana bar.',
    choices: [['Buy draughts', '']],
  },
};

export const goodsForGold = (items) => items.filter((item) => !item.equipped && !item.cards?.length && item.tradeStatus !== 'listed');

export function nearby({ x, z }) {
  if (Math.abs(x) <= 1.75 && z <= 0.95) return 'talk';
  if (Math.abs(x) <= 1.2 && z >= 3.05) return 'exit';
  return null;
}

export const destination = (action) => ({ x: 0, z: action === 'exit' ? 3.62 : 0.25, action });
