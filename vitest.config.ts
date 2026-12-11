import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig(async () => ({
  define: { __APP_VERSION__: 'null' },
  plugins: [
    cloudflareTest({
      config: true,
      miniflare: { bindings: { TEST_MIGRATIONS: await readD1Migrations('./drizzle') } },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['./src/server/test-setup.ts'],
  },
}));
