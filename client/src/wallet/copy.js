import { toast } from '../lib/toast.js';

/** `what` is the thing copied, as in "Address copied". */
export async function copy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${what} copied`, 'good');
  } catch {
    toast('This browser did not allow copying. Select the text and copy it by hand.', 'bad');
  }
}
