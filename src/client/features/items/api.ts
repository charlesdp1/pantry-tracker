import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemListResponseSchema, itemResponseSchema } from '../../../shared/schemas/items';
import type { Item, ItemInput } from '../../../shared/schemas/items';
import { request, send, sendJson } from '../../lib/http';

export const itemsQuery = queryOptions({
  queryKey: ['items'],
  queryFn: async () => (await request('/api/items', itemListResponseSchema)).items,
});

// The Item was saved but its Photo change failed; retrying from the form would create it twice.
export class PhotoSaveError extends Error {
  constructor(public readonly cause: unknown) {
    super('Photo save failed');
  }
}

// `undefined` keeps the current Photo, `null` removes it, a Blob replaces it.
export type PhotoChange = Blob | null | undefined;

async function saveItem({
  id,
  input,
  photo,
}: {
  id: string | undefined;
  input: ItemInput;
  photo: PhotoChange;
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
    throw new PhotoSaveError(error);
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

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => send(`/api/items/${id}`, { method: 'DELETE' }),
    onSettled: () => queryClient.invalidateQueries(itemsQuery),
  });
}
