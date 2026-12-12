import { bindings, defineConfig, triggers } from 'cf/config';

// Shared with scripts/d1-migrate.ts; local development keys its simulated database by it too.
export const databaseId = '3f865ad7-20c2-4fbc-ac2c-a3fb7f5991f7';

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
      // Expiration Reminders: 8:00 in Montréal in winter, 9:00 in summer (cron runs in UTC).
      triggers: [triggers.scheduled({ schedule: '0 13 * * *' })],
      assets: { notFoundHandling: 'single-page-application', runWorkerFirst: ['/api/*'] },
      env: {
        // Only non-production modes skip the Access check; production always verifies the token.
        ...(production
          ? {
              // From the `pantry` Access application; see docs/deployment.md.
              ACCESS_TEAM_DOMAIN: bindings.text('https://charlescode.cloudflareaccess.com'),
              ACCESS_AUD: bindings.text(
                '524d2e03d4dff559ef2a3905c547af24852f83c5bf65ab93efddfd84336c8edf',
              ),
            }
          : { ACCESS_DISABLED: bindings.text('true') }),
        DB: bindings.d1({ name: 'pantry-tracker', id: databaseId }),
        PHOTOS: bindings.r2({ name: 'pantry-tracker-photos' }),
        ASSETS: bindings.assets(),
        // Locally from `.dev.vars`; see docs/development.md.
        VAPID_PRIVATE_KEY: bindings.secret(),
      },
    },
  };
});
