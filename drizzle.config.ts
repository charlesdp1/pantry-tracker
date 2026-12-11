import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/server/infrastructure/schema.ts',
  out: './drizzle',
});
