import type { Item } from '../../../shared/schemas/items';
import { translations } from './translations';

// Typing on a phone keyboard often skips accents and ligatures, so "oeuf" must find "Œufs".
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae');

// Punctuation becomes spaces and the text is padded, so a term can be matched as whole words.
const spaced = (text: string) => ` ${fold(text).replaceAll(/[^a-z0-9]+/g, ' ')} `;

const groups = translations.map((terms) => {
  const folded = terms.map((term) => spaced(term).trim());
  // Whole words, each allowing a plural ending ("barres tendres"), so "ail" (garlic) does not find
  // "Maille".
  const patterns = folded.map(
    (term) => new RegExp(` ${term.split(' ').join('(?:s|es|x)? ')}(?:s|es|x)? `),
  );
  return { folded, patterns };
});

// Shorter queries would pull in too many unrelated translations.
const minTranslatedLength = 3;

function translationsOf(query: string): Array<RegExp> {
  const stem = spaced(query).trim();
  if (stem.length < minTranslatedLength) {
    return [];
  }
  // The plural typed in full ("peaches") still finds the listed singular ("peach"). Only an exact
  // singular counts, so "pois" does not turn into every word starting with "poi".
  const singulars = new Set([stem.replace(/e?s$/, ''), stem.replace(/ies$/, 'y')]);
  return groups
    .filter(({ folded }) => folded.some((term) => term.startsWith(stem) || singulars.has(term)))
    .flatMap(({ patterns }) => patterns);
}

// Built once per query: looking up translations for every Item would repeat the same work.
export function searchMatcher(search: string): (item: Pick<Item, 'name' | 'notes'>) => boolean {
  const query = fold(search.trim());
  if (query === '') {
    return () => true;
  }
  const translated = translationsOf(query);
  return (item) => {
    if (fold(item.name).includes(query) || fold(item.notes).includes(query)) {
      return true;
    }
    const text = spaced(`${item.name} ${item.notes}`);
    return translated.some((pattern) => pattern.test(text));
  };
}
