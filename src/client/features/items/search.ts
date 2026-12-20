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

// Punctuation becomes spaces, so terms and queries compare as lists of words.
const wordsOf = (text: string) =>
  fold(text)
    .replaceAll(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter((word) => word !== '');

// The plural endings each word may take: "s" always, "es" only where English needs it ("peaches",
// not "ailes" for "ail"), "x" after -au/-eu/-ou ("gâteaux") and "ies" for a final "y".
function pluralPattern(word: string): string {
  const endings = ['s'];
  if (/(?:s|x|z|ch|sh|o)$/.test(word)) {
    endings.push('es');
  }
  if (/(?:au|eu|ou)$/.test(word)) {
    endings.push('x');
  }
  if (word.endsWith('y')) {
    return `(?:${word}|${word.slice(0, -1)}ies)`;
  }
  return `${word}(?:${endings.join('|')})?`;
}

// The singulars a typed word could stand for; one of them is the word itself.
function singularsOf(word: string): Array<string> {
  const singulars = [word];
  if (word.endsWith('s')) {
    singulars.push(word.slice(0, -1));
  }
  if (/(?:s|x|z|ch|sh|o)es$/.test(word)) {
    singulars.push(word.slice(0, -2));
  }
  if (/(?:au|eu|ou)x$/.test(word)) {
    singulars.push(word.slice(0, -1));
  }
  if (word.endsWith('ies')) {
    singulars.push(`${word.slice(0, -3)}y`);
  }
  return singulars;
}

const sameWord = (typed: string, listed: string) => singularsOf(typed).includes(listed);

const groups = translations.map((terms) => {
  const words = terms.map(wordsOf);
  // Whole words, so "garlic" (ail) does not find "Maille".
  const patterns = words.map((term) => new RegExp(` ${term.map(pluralPattern).join(' ')} `));
  return { words, patterns };
});

// Shorter queries would pull in too many unrelated translations.
const minTranslatedLength = 3;

function translationsOf(query: string): Array<RegExp> {
  const typed = wordsOf(query);
  if (typed.join(' ').length < minTranslatedLength) {
    return [];
  }
  const leading = typed.slice(0, -1);
  const last = typed.at(-1) ?? '';
  const startsAs = (term: ReadonlyArray<string>) =>
    term.length >= typed.length &&
    leading.every((word, index) => sameWord(word, term[index] ?? ''));
  const exact = (term: ReadonlyArray<string>) =>
    term.length === typed.length && startsAs(term) && sameWord(last, term.at(-1) ?? '');
  const prefix = (term: ReadonlyArray<string>) =>
    startsAs(term) && (term[typed.length - 1] ?? '').startsWith(last);
  // A complete listed word only brings its own line, so "ail" (garlic) skips "aile" (wing); a word
  // still being typed brings every line it starts ("chick" → "chicken").
  const exactGroups = groups.filter(({ words }) => words.some(exact));
  const found =
    exactGroups.length > 0 ? exactGroups : groups.filter(({ words }) => words.some(prefix));
  return found.flatMap(({ patterns }) => patterns);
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
    // Only the name: notes are free text, where words like "the" (thé) or "son" are not food.
    const name = ` ${wordsOf(item.name).join(' ')} `;
    return translated.some((pattern) => pattern.test(name));
  };
}
