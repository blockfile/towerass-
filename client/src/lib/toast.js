import { create } from 'zustand';

let next = 1;
export const useToasts = create(() => ({ list: [] }));

/** tone: 'info' | 'good' | 'bad'. `time` is for news that is longer than a few words. */
export function toast(message, tone = 'info', time = tone === 'bad' ? 6000 : 3800) {
  const id = next++;
  useToasts.setState((s) => ({ list: [...s.list.filter((t) => t.message !== message), { id, message, tone }].slice(-3) }));
  setTimeout(() => dismiss(id), time);
}
export const dismiss = (id) => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }));
