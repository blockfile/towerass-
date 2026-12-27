/** Party state and messages for the screens, on top of the live connection. */
import { levelFor, levelsShort } from '@ascension/shared';
import { net, useParty } from '../net/socket.js';
import { listOf } from './format.js';
import { toast } from './toast.js';

export { useParty };
export { PARTY_LIMIT } from '@ascension/shared';
/** The members whose level is too low for where the party goes. They cannot be ready. */
export const tooLow = ({ members, floorId, difficultyId }) => members.filter((m) => levelsShort(m.level, floorId, difficultyId));
/** The same in words, or null: "Mira and Tom need level 12 for this floor." `heroId` is who reads it. */
export function tooLowWords(party, heroId) {
  const low = tooLow(party);
  if (!low.length) return null;
  const mine = low.find((m) => m.characterId === heroId);
  const names = listOf([...(mine ? ['You'] : []), ...low.filter((m) => m !== mine).map((m) => m.name)]);
  return `${names} ${mine || low.length > 1 ? 'need' : 'needs'} level ${levelFor(party.floorId, party.difficultyId)} for this floor.`;
}
/** send('party.join', { code }) */
export function send(t, data) {
  if (!net.send({ t, ...data })) toast('Not connected yet. Try again in a moment.', 'bad');
}
