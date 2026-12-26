/** Party state and messages for the screens, on top of the live connection. */
import { net, useParty } from '../net/socket.js';
import { toast } from './toast.js';

export { useParty };
export const PARTY_LIMIT = 5;
/** send('party.join', { code }) */
export function send(t, data) {
  if (!net.send({ t, ...data })) toast('Not connected yet. Try again in a moment.', 'bad');
}
