import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => ({
  define: { __APP_VERSION__: 'null' },
  plugins: [
    cloudflareTest({
      config: true,
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations('./drizzle'),
          // Test-only key pair: it signs pushes no real push service ever receives.
          VAPID_PRIVATE_KEY:
            '{"alg":"ES256","key_ops":["sign"],"ext":true,"kty":"EC","x":"vg35BlsQs5l-Yqb_bZ-zzRf0kI9sqkG9oWNRN6fXmHI","y":"TmNdo9tZdHgeZeZH31o89Gy5uqVrBThxE7xZrwNuAck","crv":"P-256","d":"kdXxlDbsQXcEulKOYVdS3XA0QwkRzAxQB5SDNHoLRZs"}',
        },
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['./src/server/test-setup.ts'],
  },
}));
