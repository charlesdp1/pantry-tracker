import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  itemListResponseSchema,
  itemResponseSchema,
  usingResponseSchema,
} from '../../../shared/schemas/items';
import type { Opening } from '../../../shared/expiration';
import type { Item, ItemInput } from '../../../shared/schemas/items';
import { request, send, sendJson } from '../../lib/http';

export const itemsQuery = queryOptions({
  queryKey: ['items'],
  queryFn: async () => (await request('/api/items', itemListResponseSchema)).items,
});

// The Item was saved but a later step failed; retrying from the form would create it twice.
export class AfterSaveError extends Error {
  constructor(
    public readonly step: 'photo' | 'opening',
    public readonly cause: unknown,
  ) {
    super(`Item saved, ${step} failed`);
  }
}

// `undefined` keeps the current Photo, `null` removes it, a Blob replaces it.
export type PhotoChange = Blob | null | undefined;

const openItem = (id: string, opening: Opening) =>
  request(`/api/items/${id}/open`, itemResponseSchema, sendJson('POST', opening));

// `opening` opens one unit after saving, once the Photo is in place for a split-off Item to copy.
async function saveItem({
  id,
  input,
  photo,
  opening,
}: {
  id: string | undefined;
  input: ItemInput;
  photo: PhotoChange;
  opening?: Opening;
}): Promise<Item> {
  let { item } = await request(
    id ? `/api/items/${id}` : '/api/items',
    itemResponseSchema,
    sendJson(id ? 'PUT' : 'POST', input),
  );
  try {
    if (photo) {
      ({ item } = await request(`/api/items/${item.id}/photo`, itemResponseSchema, {
        method: 'PUT',
        headers: { 'Content-Type': photo.type },
        body: photo,
      }));
    } else if (photo === null && item.photoId) {
      ({ item } = await request(`/api/items/${item.id}/photo`, itemResponseSchema, {
        method: 'DELETE',
      }));
    }
  } catch (error) {
    throw new AfterSaveError('photo', error);
  }
  if (opening) {
    try {
      ({ item } = await openItem(item.id, opening));
    } catch (error) {
      throw new AfterSaveError('opening', error);
    }
  }
  return item;
}

export function useSaveItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveItem,
    onSettled: () => queryClient.invalidateQueries(itemsQuery),
  });
}

export function useOpenItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, opening }: { id: string; opening: Opening }) => openItem(id, opening),
    onSettled: () => queryClient.invalidateQueries(itemsQuery),
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => send(`/api/items/${id}`, { method: 'DELETE' }),
    onSettled: () => queryClient.invalidateQueries(itemsQuery),
  });
}

// The new ×N shows as soon as the row closes, before the server answers.
export function useUseItem() {
  const queryClient = useQueryClient();
  const changeQuantity = (id: string, change: 1 | -1) =>
    queryClient.setQueryData(itemsQuery.queryKey, (items) =>
      items?.map((item) => (item.id === id ? { ...item, quantity: item.quantity + change } : item)),
    );
  return useMutation({
    // Offline, the default would hold the request in memory, where closing the app loses it
    // silently. This fails at once instead.
    networkMode: 'always',
    mutationFn: (id: string) =>
      request(`/api/items/${id}/use`, usingResponseSchema, sendJson('POST', {})),
    onMutate: async (id) => {
      await queryClient.cancelQueries(itemsQuery);
      const item = queryClient
        .getQueryData(itemsQuery.queryKey)
        ?.find((cached) => cached.id === id);
      const lowered = item !== undefined && item.quantity > 1;
      if (lowered) {
        changeQuantity(id, -1);
      }
      return { lowered };
    },
    // The refetch below cannot correct the Quantity while offline.
    onError: (_error, id, context) => {
      if (context?.lowered) {
        changeQuantity(id, 1);
      }
    },
    onSettled: () => queryClient.invalidateQueries(itemsQuery),
  });
}
