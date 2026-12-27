# Digital Bouquet
Needs Node 18+. No packages to install.

    npm start        # http://localhost:3000

Routes: `/` builder, `/b/<id>` receiver.

## Putting it online
Deploy to any Node host (start command `npm start`, serve over HTTPS).
Bouquets are JSON files in `DATA_DIR` (default `./data`). **Use a persistent disk**;
on hosts with temporary storage, links stop working after a restart or redeploy.

## Good to know
- Anyone with a link can open that bouquet, including its photo, until it expires (24 hours by default, or 48).
  There is no delete button.
- After expiry the link answers 410 Gone. A cleanup job (at startup, then every 10 minutes; `CLEANUP_MS`)
  deletes the bouquet's JSON, which holds the photo. An empty `<id>.gone` marker stays for 30 days,
  after which the link answers 404.
- Bouquets saved by the earlier version expire 48 hours after they were written.
- Expiry can't recall screenshots, saved pictures or host backups.
- New bouquets are limited to 30 per hour per connecting address (`RATE_LIMIT`). Behind a proxy that is
  shared by everyone, so raise it or limit at the proxy.
- The language toggle switches the page's own wording, not the letter.
- Fonts load from Google Fonts.
