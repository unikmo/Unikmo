# Partner portal — deployment notes

This feature adds a hotel/airline Partner Portal (`/partner`), Super Admin partner tools (`/admin/partners`), and unguessable reveal links (`/r/<token>`). It stores partner data in local SQLite on the VPS. It does not use Supabase, Vercel, Cloudflare Workers, or MongoDB.

Do not deploy until the owner reviews and merges.

## Why reveal URLs are `/r/<token>`

The original partner brief asked for links shaped like `https://unikmo.com/<code_id>`. Sequential or printed labels such as `UKM-1250` must never appear in a public URL. Public QR codes and digital links therefore use:

`https://unikmo.com/r/<16-char-base64url-token>`

The `/r/` prefix lets the app apply `X-Robots-Tag: noindex, nofollow, noarchive` and a robots.txt disallow without colliding with marketing routes. Printed labels (`UKM-1001`) remain staff-facing only, for batch tracking and card activation.

Existing `/hotel/<accessToken>` Tisonik hotel-card routes are unchanged.

## Environment variables

Add these to the systemd unit or the app environment file used by `unikmo-vps.service`:

```
UNIKMO_PARTNER_DATA_DIR=/home/unikmoadmin/.local/share/unikmo/privatemedia
UNIKMO_PUBLIC_ORIGIN=https://unikmo.com
```

`UNIKMO_PARTNER_DATA_DIR` is optional. If unset, the app uses the directory above and stores `partner-portal.sqlite` there.

`UNIKMO_SQLITE_PATH` remains a backward-compatible full-file override. If set, it wins over `UNIKMO_PARTNER_DATA_DIR`.

`UNIKMO_PUBLIC_ORIGIN` is optional. If unset, the app uses `BASE_URL`, then `https://unikmo.com`.

Keep existing `JWT_SECRET`, `MONGODB_URI`, and other production variables. Partner routes do not read MongoDB.

## SQLite path and permissions

- File: `partner-portal.sqlite` (plus `-wal` / `-shm` while the process is running)
- Directory must be writable by the service user. Production already allows `~/.local/share/unikmo/privatemedia` under `ProtectSystem=strict`.
- Do not reuse `airline-enquiries.sqlite`. That file belongs to the separate airlines enquiry store.
- The app creates the directory and schema on first use (`CREATE TABLE IF NOT EXISTS`).
- Suggested permissions after first start:

```
sudo -u unikmoadmin mkdir -p /home/unikmoadmin/.local/share/unikmo/privatemedia
sudo chmod 750 /home/unikmoadmin/.local/share/unikmo/privatemedia
```

The Node process must be able to create and write the SQLite file in that directory.

## Migration notes

- No MongoDB migration.
- No change to existing Moment Keys, hotel cards, checkout, or Tisonik sync.
- First request to a partner/admin/reveal route initializes the SQLite schema.
- Back up `partner-portal.sqlite` with the rest of `privatemedia` before later upgrades.

## VPS deployment (after merge approval)

Build in the source checkout, then copy the standalone bundle. Do not restart production until the owner authorizes the release.

1. Fetch the merged commit on the VPS source checkout.
2. Install and build:

```
cd /path/to/unikmo-source
npm ci
npm run qa:offline
npx tsc --noEmit
npm run build
```

3. Assemble the standalone runtime (adjust destination to the live app directory):

```
rsync -a --delete .next/standalone/ /path/to/unikmo-app/
mkdir -p /path/to/unikmo-app/.next
rsync -a .next/static /path/to/unikmo-app/.next/static
rsync -a public /path/to/unikmo-app/public
```

4. Confirm `UNIKMO_PARTNER_DATA_DIR` is set for `unikmo-vps.service`, then restart:

```
sudo systemctl restart unikmo-vps
sudo systemctl status unikmo-vps --no-pager
```

5. Verify crawler headers and robots:

```
curl -sI https://unikmo.com/admin/login | grep -i x-robots-tag
curl -sI https://unikmo.com/partner/login | grep -i x-robots-tag
curl -sI https://unikmo.com/r/abcdefghijklmnop | grep -i x-robots-tag
curl -s https://unikmo.com/robots.txt
```

Expected header value on those routes: `noindex, nofollow, noarchive`.

Expected robots.txt disallows include `/admin`, `/partner`, and `/r/`.

6. Smoke-test without using real guest data:

- Sign in at `/admin/login`, open `/admin/partners`, create a test partner, generate a magic link.
- Open the magic link, confirm `/partner` loads.
- Assign one digital credit, create a reveal link, open `/r/<token>`, confirm the message appears and the printed label is absent from the URL.
- Create a tiny batch, download the CSV, confirm each QR URL is `/r/<token>` and the CSV label column is `UKM-…`.

## Security notes

- Public tokens: `crypto.randomBytes(12).toString('base64url')` (16 characters).
- Magic-link and session tokens are longer random values, stored as SHA-256 hashes, compared in constant time.
- Magic links expire after 24 hours, are single-use, and can be revoked (this also clears partner sessions).
- Partner session cookie: `partner-session`, httpOnly, `SameSite=Lax`, `Secure` in production.
- Mutations check same-origin `Origin`/`Referer`.
- Magic-link login and card activation are rate-limited.
- Video URLs must be `http:` or `https:`.
- Partner APIs scope every query to the authenticated partner.
- Contact emails are stored for admin use and are not rendered on public reveal pages.
