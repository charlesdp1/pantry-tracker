# Run on Cloudflare's free tier

Pantry Tracker is a free, two-person hobby app that stores Photos, so it runs as one Cloudflare Worker (Hono API + static SPA) with D1, R2 and Cloudflare Access, on the same account as `charlescode.ca`. One vendor covers app, database, Photo storage and login at no cost.

## Considered Options

- **Firebase**: Cloud Storage requires the pay-as-you-go Blaze plan for new projects since October 2024, so Photos would need a card on file and have no hard spending cap.
- **Vercel + Neon + Vercel Blob**: free and capped, but needs a second vendor for the database and our own login code, since Vercel Hobby has no equivalent of Access for a second person.
- **Supabase**: free projects pause after 7 days without activity, which a pantry app can easily hit.

## Consequences

Free limits are account-wide (Workers requests, D1 reads/writes, R2 storage), shared with the other projects on the account. Expected usage is under 1% of each. When D1 hits a daily limit, every database on the account fails until 00:00 UTC.

The Workers Free plan allows **10 ms of CPU per request**. Keep each request's work small:

- Photos are resized in the browser before upload; the Worker never decodes or transforms images.
- Photo uploads and downloads stream between the request and R2 without being buffered or parsed in JavaScript.
- Lists are bounded by the size of one household's Pantry; revisit if a request has to scan more than that.

See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time).
