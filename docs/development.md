# Local development

```bash
bun install
bun run db:migrate   # apply migrations to the local simulated D1
bun run dev          # http://127.0.0.1:5174, no login
```

Local D1 and R2 state lives in ignored `.cloudflare/state/`. Port 5174 is fixed so it never collides
with clinic-ops on 5173.

## Configuration

The Worker is configured in `cloudflare.config.ts` (Cloudflare Vite plugin 2 and the `cf` CLI), not
`wrangler.jsonc`; see [ADR 0002](adr/0002-cf-config.md). Production is `ctx.mode === 'production'`
(`vite build`, `cf deploy`); every other mode uses local simulated resources and skips the Access
check.

## Schema changes

Edit `src/server/infrastructure/schema.ts`, then `bun run db:generate -- --name=<change>` and review
the SQL in `drizzle/`. Let Charles validate a migration before it is applied anywhere shared. A
migration already applied to production is immutable: add a new one.

`cf d1 migrations apply` takes the database id, not a name, and targets the remote database unless
told `--local`; `scripts/d1-migrate.ts` reads the id from `cloudflare.config.ts` and defaults to
local.

## Verification

`bun run check` runs oxlint (with type checking), knip, `tsc` and the tests. Husky runs oxlint and
oxfmt on staged files. Tests run in workerd through `@cloudflare/vitest-plugin`, with migrations
applied by `src/server/test-setup.ts` and storage isolated per test file.

For UI changes, check a 390 px wide viewport first.
