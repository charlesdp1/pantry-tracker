import { describe, expect, it } from 'vitest';
import { matchesSearch } from './search';

const item = { name: 'Pâtes fraîches', notes: 'Lasagne de maman' };

describe('matchesSearch', () => {
  it('matches every Item when the search is blank', () => {
    expect(matchesSearch(item, '  ')).toBe(true);
  });

  it('matches part of the name, ignoring case and accents', () => {
    expect(matchesSearch(item, 'PATE')).toBe(true);
    expect(matchesSearch(item, 'fraich')).toBe(true);
  });

  it('matches the notes', () => {
    expect(matchesSearch(item, 'maman')).toBe(true);
  });

  it('matches ligatures typed as two letters', () => {
    expect(matchesSearch({ name: 'Œufs', notes: '' }, 'oeuf')).toBe(true);
  });

  it('rejects text found in neither the name nor the notes', () => {
    expect(matchesSearch(item, 'poulet')).toBe(false);
  });
});
