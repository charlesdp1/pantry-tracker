# Configure the Worker with `cloudflare.config.ts` and `cf`

The Worker uses the Cloudflare Vite plugin 2 with `cloudflare.config.ts` and the `cf` CLI instead of
the plugin 1.x and `wrangler.jsonc` that clinic-ops uses. Plugin 2.0 went stable on 2026-12-08; this
repo deliberately adopts it early to try the new setup on a low-stakes project before migrating
clinic-ops (`npx @cloudflare/codemods wrangler-to-cf`).

## Consequences

- No named environments: `ctx.mode === 'production'` selects production; Vite dev and tests use
  local simulated D1 and R2.
- `cf d1 migrations apply` needs the database id and defaults to remote, hence
  `scripts/d1-migrate.ts`.
- Tests use `@cloudflare/vitest-plugin` (`config: true`) instead of clinic-ops' `bun test` with
  Miniflare: there are no UI tests here, and the plugin runs the Worker in workerd with bindings read
  from the same config.
