import { create } from 'zustand';

let next = 1;
export const useToasts = create(() => ({ list: [] }));

/** tone: 'info' | 'good' | 'bad' */
export function toast(message, tone = 'info') {
  const id = next++;
  useToasts.setState((s) => ({ list: [...s.list.filter((t) => t.message !== message), { id, message, tone }].slice(-3) }));
  setTimeout(() => dismiss(id), tone === 'bad' ? 6000 : 3800);
}
export const dismiss = (id) => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }));
