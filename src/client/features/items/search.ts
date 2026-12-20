import type { Item } from '../../../shared/schemas/items';

// Typing on a phone keyboard often skips accents and ligatures, so "oeuf" must find "Œufs".
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae');

export function matchesSearch(item: Pick<Item, 'name' | 'notes'>, search: string): boolean {
  const query = fold(search.trim());
  return query === '' || fold(item.name).includes(query) || fold(item.notes).includes(query);
}
