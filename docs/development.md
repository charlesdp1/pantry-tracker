# Local development

```bash
bun install
bun run db:migrate   # apply migrations to the local simulated D1
bun run dev          # http://127.0.0.1:5174, no login
```

Local D1 and R2 state lives in ignored `.cloudflare/state/`. Port 5174 is fixed so it never collides
with clinic-ops on 5173. When Vite reports another dev process for this project, reuse that
server.

## Expiration Reminders

The Worker signs pushes with a VAPID key pair. Locally the private key comes from the ignored
`.dev.vars`; generate one with `bunx @pushforge/builder vapid` and store the printed JWK on one
line:

```bash
VAPID_PRIVATE_KEY='{"kty":"EC","crv":"P-256","x":"…","y":"…","d":"…"}'
```

Tests use their own key from `vitest.config.ts` and never reach a real push service.

Test on a desktop browser: `localhost` is a secure context, so the service worker and push work
under `bun run dev`. Turn reminders on in Réglages, then:

- run the daily cron for any date, `time` being epoch milliseconds
  (`date -d '2027-01-05 13:00Z' +%s000`):
  `curl "http://127.0.0.1:5174/cdn-cgi/local/scheduled?cron=0+13+*+*+*&time=<ms>"`;
- or check only the notification's layout from Chrome DevTools → Application → Service workers →
  Push, with a payload such as `{"title":"1 article à surveiller","body":"Expire aujourd’hui : lait"}`.

A phone cannot use the local server (plain HTTP over the LAN is not a secure context): use
« Envoyer un rappel test » in production instead. On an iPhone, push works only once Bouffe is
added to the Home Screen.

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
