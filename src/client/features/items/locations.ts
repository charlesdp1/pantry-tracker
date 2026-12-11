import type { ItemLocation } from '../../../shared/schemas/items';

export const locationLabels: Record<ItemLocation, string> = {
  fridge: 'Frigo',
  freezer: 'Congélateur',
  cupboard: 'Armoire',
};

export const noLocationLabel = 'Sans emplacement';
