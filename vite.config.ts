import { fileURLToPath, URL } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(process.env.APP_RELEASE_VERSION ?? null),
  },
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  plugins: [react({ compiler: true }), cloudflare()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src/client', import.meta.url)) },
  },
});
