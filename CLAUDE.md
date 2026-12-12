# pantry-tracker

## Product constraints

- Mobile first: the app is used almost only on phones. Design for a ~390 px wide touch screen first (thumb-reachable primary actions, touch targets of at least 44 px, no hover-only interactions), then let it scale up to desktop.
- Both users are on iPhone: iOS Safari is the browser that must work. Check every web API against Safari (e.g. `BarcodeDetector` is unavailable there).
- At most two users, one household, sharing one Pantry. Prefer the simple design this allows: last write wins with no conflict detection, no per-user data, no pagination, no realtime sync.
- The UI is in French; code, docs and `GLOSSARY.md` stay in English.

## Coding conventions

- Follow `CODING_STANDARDS.md`.
- Before generating a migration, adding a route or writing tests, read `docs/development.md`.
- Always let me validate a migration before applying it.
- Before handing off, run `bun run check`.
- Releases: `bun run deploy`; see `docs/deployment.md`.
- Production runs on the Workers Free plan: 10 ms of CPU per request. Respect the budget in
  [ADR 0001](docs/adr/0001-cloudflare-free-tier.md#consequences).

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `charlesdp1/pantry-tracker` (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Use the default labels for the five canonical triage roles. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
