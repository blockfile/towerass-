import { useMutation } from '@tanstack/react-query';
import { net } from '../net/socket.js';
import { api } from './api.js';
import { setMe } from './me.js';
import { toast } from './toast.js';

/** Keep the live connection and the active inventory on the same hero. */
export function useSelectHero(onSelected) {
  return useMutation({
    mutationFn: (id) => api.post(`/characters/${id}/select`),
    onSuccess: ({ me }) => {
      setMe(me);
      net.takeOver();
      onSelected?.();
      toast(`Now playing ${me.character.name}`, 'good');
    },
    onError: (e) => toast(e.message, 'bad'),
  });
}
