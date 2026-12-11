import { bindings, defineConfig } from 'cf/config';

// Shared with scripts/d1-migrate.ts; local development keys its simulated database by it too.
// Placeholder until the production database exists (docs/deployment.md).
export const databaseId = '49dac55c-5b84-4902-9153-2c1575a72ddf';

// `production` is the mode of `cf build` and `cf deploy`; `cf dev`, Vite dev and tests use other
// modes with local simulated D1 and R2.
export default defineConfig((ctx) => {
  const production = ctx.mode === 'production';
  return {
    accountId: 'f68b7babcc315f310b9e197b9052cf34',
    worker: {
      name: 'pantry-tracker',
      compatibilityDate: '2026-12-01',
      entrypoint: 'src/server/index.ts',
      workersDev: false,
      previewUrls: false,
      domains: ['pantry.charlescode.ca'],
      observability: { enabled: true },
      assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
      env: {
        // Only non-production modes skip the Access check; production always verifies the token.
        ...(production
          ? {
              // Filled in from the Access application; see docs/deployment.md.
              ACCESS_TEAM_DOMAIN: bindings.text(''),
              ACCESS_AUD: bindings.text(''),
            }
          : { ACCESS_DISABLED: bindings.text('true') }),
        DB: bindings.d1({ name: 'pantry-tracker', id: databaseId }),
        PHOTOS: bindings.r2({ name: 'pantry-tracker-photos' }),
        ASSETS: bindings.assets(),
      },
    },
  };
});
