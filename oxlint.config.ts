import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  // Reports TypeScript's errors too, from the type-aware program it builds anyway.
  options: { ...cloudflare.options, typeCheck: true },
  rules: {
    // `...(x ? { x } : {})` is the idiomatic way to omit optional properties.
    'quality/no-conditional-empty-object-spread': 'off',
    // React Compiler rules: code that breaks them is silently left unoptimized.
    'react/error-boundaries': 'error',
    'react/globals': 'error',
    'react/immutability': 'error',
    'react/incompatible-library': 'error',
    'react/preserve-manual-memoization': 'error',
    'react/purity': 'error',
    'react/refs': 'error',
    'react/set-state-in-effect': 'error',
    'react/set-state-in-render': 'error',
    'react/static-components': 'error',
    'react/unsupported-syntax': 'error',
    'react/use-memo': 'error',
  },
  // Oxlint reads env only from the root config, not from extends.
  env: cloudflare.env,
  ignorePatterns: [
    'drizzle/meta/**',
    'src/client/routeTree.gen.ts',
    '.cloudflare/**',
    '.claude/**',
  ],
  overrides: [
    {
      // shadcn/ui primitives keep upstream's style so components can be re-added cleanly.
      files: ['src/client/components/ui/**'],
      rules: { 'import/no-namespace': 'off' },
    },
    {
      files: ['**/*.test.ts', 'scripts/**'],
      rules: {
        '@nkzw/no-instanceof': 'off',
        'quality/no-known-value-widening': 'off',
        'quality/no-object-parameters': 'off',
        'quality/no-unknown-returns': 'off',
        'quality/no-unsafe-dictionary-type': 'off',
      },
    },
    {
      // CLI scripts report to the terminal.
      files: ['scripts/**'],
      rules: { 'no-console': 'off' },
    },
  ],
});
