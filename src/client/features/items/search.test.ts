import { describe, expect, it } from 'vitest';
import { searchMatcher } from './search';
import { translations } from './translations';

const item = { name: 'Pâtes fraîches', notes: 'Lasagne de maman' };
const named = (name: string) => ({ name, notes: '' });
const finds = (search: string, name: string) => searchMatcher(search)(named(name));

describe('searchMatcher', () => {
  it('matches every Item when the search is blank', () => {
    expect(searchMatcher('  ')(item)).toBe(true);
  });

  it('matches part of the name, ignoring case and accents', () => {
    expect(searchMatcher('PATE')(item)).toBe(true);
    expect(searchMatcher('fraich')(item)).toBe(true);
  });

  it('matches the notes', () => {
    expect(searchMatcher('maman')(item)).toBe(true);
  });

  it('matches ligatures typed as two letters', () => {
    expect(finds('oeuf', 'Œufs')).toBe(true);
  });

  it('rejects text found in neither the name nor the notes', () => {
    expect(searchMatcher('poulet')(item)).toBe(false);
  });
});

describe('searchMatcher across French and English', () => {
  it('finds an Item named in the other language', () => {
    expect(finds('chicken', 'poitrine poulet')).toBe(true);
    expect(finds('thon', 'tuna steak')).toBe(true);
    expect(finds('épinards', 'Spinach')).toBe(true);
  });

  it('translates from the start of a word, once three letters are typed', () => {
    expect(finds('chick', 'poitrine poulet')).toBe(true);
    expect(finds('ch', 'poitrine poulet')).toBe(false);
  });

  it('matches plurals on either side', () => {
    expect(finds('peaches', 'Pêches tranchées')).toBe(true);
    expect(finds('eggs', 'Oeufs de poisson')).toBe(true);
    expect(finds('shrimp', 'Crevettes')).toBe(true);
  });

  it('translates phrases', () => {
    expect(finds('chickpeas', 'Pois Chiches Biologiques')).toBe(true);
    expect(finds('ice cream', 'crème glacée café')).toBe(true);
    expect(finds('fromage à la crème', 'cream cheese')).toBe(true);
    expect(finds('corn', 'Niblets')).toBe(true);
    expect(finds('granola bar', 'Barres tendres')).toBe(true);
    expect(finds('ground pork', 'Porc haché')).toBe(true);
    expect(finds('ground beef', 'Boeuf haché')).toBe(true);
  });

  it('matches a translation only as whole words', () => {
    expect(finds('garlic', 'Maille Dijon Originale')).toBe(false);
    expect(finds('garlic', 'Ailes de poulet')).toBe(false);
  });

  it('finds the translation once a plural is typed in full', () => {
    expect(finds('apples', 'Pomme')).toBe(true);
    expect(finds('pommes', 'Apple sauce')).toBe(true);
    expect(finds('crevettes', 'Shrimp')).toBe(true);
    expect(finds('fraises', 'Strawberries')).toBe(true);
    expect(finds('cookies', 'Biscuits')).toBe(true);
    expect(finds('gâteaux', 'Cake')).toBe(true);
  });

  it('translates phrases typed in the plural', () => {
    expect(finds('pommes de terre', 'Potatoes')).toBe(true);
    expect(finds('haricots verts', 'Green beans')).toBe(true);
    expect(finds('barres tendres', 'Granola bar')).toBe(true);
  });

  it('keeps a complete word to its own translation', () => {
    expect(finds('ail', 'Chicken wings')).toBe(false);
    expect(finds('pois', 'Fish sticks')).toBe(false);
  });

  it('translates only the name, not free-text notes', () => {
    expect(searchMatcher('tea')({ name: 'Lait', notes: 'in the freezer' })).toBe(false);
  });

  it('keeps every listed name non-empty and unique within its line', () => {
    for (const terms of translations) {
      expect(terms.every((term) => term.trim() !== '')).toBe(true);
      expect(new Set(terms).size).toBe(terms.length);
    }
  });
});
