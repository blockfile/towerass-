import { QueryClient, useMutation, useQuery } from '@tanstack/react-query';
import { api, askHero } from './api.js';
import { toast } from './toast.js';

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });

const KEY = ['me'];
/** The signed-in account: { email, characters, character, fight }, or null when signed out. */
async function fetchMe() {
  try {
    return await api.get('/me');
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

askHero(() => queryClient.getQueryData(KEY)?.character?.id);

export function useMe() {
  return useQuery({ queryKey: KEY, queryFn: fetchMe });
}
export const setMe = (me) => queryClient.setQueryData(KEY, me);
/** Fetch again, for example after a fight ends. Resolves to the new value. */
export const refreshMe = () => queryClient.fetchQuery({ queryKey: KEY, queryFn: fetchMe, staleTime: 0 });

/**
 * A change to the hero: posts, stores the returned account, and reports failures.
 * `onDone(outcome, input)` runs after the account is updated. Changes with the same `queue` are sent one after the other.
 * Return true from onFail(error, input) when the page handles the error itself.
 */
export function useChange(path, { onDone, onFail, queue } = {}) {
  return useMutation({
    scope: queue && { id: queue },
    mutationFn: (body) => api.post(path, body),
    onSuccess: (data, input) => {
      setMe(data.me);
      onDone?.(data.outcome, input);
    },
    onError: (err, input) => {
      if (err.status === 401) setMe(null);
      // The page was out of date: show the message, then catch up.
      else if (err.status === 404 || err.status === 409) refreshMe().catch(() => {});
      if (!onFail?.(err, input)) toast(err.message, 'bad');
    },
  });
}
