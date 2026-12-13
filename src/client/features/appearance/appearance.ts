export type Appearance = 'light' | 'system' | 'dark';

// The inline script in index.html reads this key too, to apply the palette before first paint.
const storageKey = 'appearance';
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

export function savedAppearance(): Appearance {
  const saved = localStorage.getItem(storageKey);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function chooseAppearance(appearance: Appearance) {
  if (appearance === 'system') {
    localStorage.removeItem(storageKey);
  } else {
    localStorage.setItem(storageKey, appearance);
  }
  applyAppearance();
}

function applyAppearance() {
  const appearance = savedAppearance();
  const dark = appearance === 'dark' || (appearance === 'system' && systemDarkQuery.matches);
  const root = document.documentElement;
  root.classList.toggle('ion-palette-dark', dark);
  // iOS paints the status bar of the home-screen app with this colour.
  const background = getComputedStyle(root).getPropertyValue('--ion-background-color').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
}

export function followSystemAppearance() {
  systemDarkQuery.addEventListener('change', applyAppearance);
}
