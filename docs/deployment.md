# Production deployment

Production is `pantry.charlescode.ca` on Charles's personal Cloudflare account (the one serving
`charlescode.ca`).

## Releases

Commit and push `main`, then:

```bash
bun run deploy
```

Copied from clinic-ops: versions and tags are `YYYY.M.N` (the counter restarts each UTC month). The
command requires a clean `main` matching `origin/main`; it builds, applies D1 migrations, runs
`cf deploy --prebuilt --tag <version>`, then pushes an annotated tag. Recovery options
(`--resume`, `--retry`, `--confirm-deployed`, `--redeploy X.Y.Z`) behave as in clinic-ops; the
recovery record is `pantry-tracker-release.json` in the Git directory.

## First-time setup

Do these once, in order, before the first release.

1. `bunx cf auth login`, then `bunx cf auth whoami` shows the `charlescode.ca` account.
2. Create the database: `bunx cf d1 create` (name `pantry-tracker`). Put its id in `databaseId` in
   `cloudflare.config.ts`. Local data is keyed by that id, so run `bun run db:migrate` again
   afterwards.
3. Create the R2 bucket `pantry-tracker-photos` (private; no public access, no custom domain).
4. In Zero Trust → Access → Applications, add a self-hosted application for
   `pantry.charlescode.ca` covering the whole hostname. Policy: allow only the emails
   `charlesdemerspotvin@gmail.com` and `dallaire.mariechristine@gmail.com` (one-time PIN login).
5. Copy the application's AUD tag and the team domain (`https://<team>.cloudflareaccess.com`) into
   `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` in `cloudflare.config.ts`. Without them every API request
   fails with 500.
6. Generate the VAPID key pair for Expiration Reminders with `bunx @pushforge/builder vapid` and
   store the printed private JWK with `bunx cf workers secrets update VAPID_PRIVATE_KEY`. The
   public key is derived from it. Replacing the key later breaks every existing subscription:
   each device must turn reminders off and on again.
7. Commit, push, `bun run deploy`.

Verify: signed out, the page and `/api/items` both redirect to the Access login; signed in, both
users can add an Item with a Photo, and « Envoyer un rappel test » in Réglages shows a notification
on each phone.

`workersDev` and `previewUrls` stay `false` so no other URL bypasses Access.
