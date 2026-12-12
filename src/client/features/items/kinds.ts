import type { Kind } from '../../../shared/schemas/items';

export const kindDisplay: Record<Kind, { emoji: string; label: string }> = {
  meat: { emoji: '🥩', label: 'Viandes' },
  seafood: { emoji: '🐟', label: 'Poissons et fruits de mer' },
  dairy: { emoji: '🧀', label: 'Produits laitiers et œufs' },
  fruits: { emoji: '🍎', label: 'Fruits' },
  vegetables: { emoji: '🥕', label: 'Légumes' },
  grains: { emoji: '🌾', label: 'Céréales et pâtes' },
  legumes: { emoji: '🥜', label: 'Noix et légumineuses' },
  bakery: { emoji: '🍞', label: 'Boulangerie' },
  canned: { emoji: '🥫', label: 'Conserves' },
  condiments: { emoji: '🧂', label: 'Condiments et épices' },
  snacks: { emoji: '🍪', label: 'Collations' },
  drinks: { emoji: '🧃', label: 'Boissons' },
  leftovers: { emoji: '🍲', label: 'Restes' },
};

export const otherKind = { emoji: '📦', label: 'Autre' };

export const kindOf = (kind: Kind | null) => (kind ? kindDisplay[kind] : otherKind);
