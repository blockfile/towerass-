import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';

/**
 * Whether wallets work at this address: { on, origin }. `origin` is an address where they do, or null. They count as on
 * until the server says otherwise, so that no button pops up late; connecting says it if something is wrong.
 */
export function useWalletOptions() {
  const { data = { on: true, origin: null } } = useQuery({ queryKey: ['wallet', 'options'], queryFn: () => api.get('/wallet/options'), staleTime: Infinity });
  return data;
}
