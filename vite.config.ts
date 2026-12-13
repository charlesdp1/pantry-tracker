import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(process.env.APP_RELEASE_VERSION ?? null),
  },
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  plugins: [react({ compiler: true }), cloudflare()],
  build: {
    // Ionic is ~60% of the main chunk (1.2 MB) and does not split: lazy-loading the modals saves 7%,
    // stripping its unused Material Design CSS 6% gzipped. The limit still flags a regression such
    // as the untreeshaken Ionic below.
    chunkSizeWarningLimit: 1300,
    rolldownOptions: {
      // Rolldown ignores the `"sideEffects": false` that Ionic declares in the nested
      // `@ionic/core/components/package.json`, so every Ionic component was bundled (1.5 MB).
      treeshake: {
        moduleSideEffects: (id) => (id.includes('/@ionic/core/components/') ? false : undefined),
      },
    },
  },
});
