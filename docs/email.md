# Transactional email

UNIKMO sends mail from the app process. It does not use Vercel, Supabase, or Netlify mail.

## Environment variables

Set these on the VPS service. Do not commit secret values.

| Name | Purpose |
| --- | --- |
| `SMTP_HOST` | SMTP host. Default `mail.unikmo.com`. |
| `SMTP_PORT` | SMTP port. Default `465`. |
| `SMTP_SECURE` | `true` for implicit TLS. Default `true`. |
| `SMTP_USER` | Mailbox login. |
| `SMTP_PASS` | Mailbox password. |
| `MAIL_FROM` | From header. Default `UNIKMO <noreply@unikmo.com>`. |
| `MAIL_TRANSPORT` | Optional. `smtp` (default), `resend`, or `mailgun`. |
| `RESEND_API_KEY` | Required only when `MAIL_TRANSPORT=resend`. |
| `MAILGUN_API_KEY` | Required only when `MAIL_TRANSPORT=mailgun`. |
| `MAILGUN_DOMAIN` | Required only when `MAIL_TRANSPORT=mailgun`. |
| `ADMIN_NOTIFY_EMAIL` | Instant lead and checkout alerts. Default `mbanwie@gmail.com`. |
| `UNIKMO_CONTACT_DB_PATH` | Optional SQLite path for saved contact messages. |

`BASE_URL` is still used in customer emails for unlock and upload links.

## SPF and DKIM for noreply on Host Europe

Send as `noreply@unikmo.com` through the Host Europe mailbox that `SMTP_USER` authenticates.

1. In DNS for `unikmo.com`, publish one SPF TXT record. Host Europe’s documented value is:

   `v=spf1 a mx include:spf.server-he.de -all`

   If the app server also sends mail directly, add that server IP, for example `ip4:203.0.113.10`, and keep a single SPF record.

2. Enable DKIM in the Host Europe KIS for the package that hosts the mailbox. If the domain uses Host Europe nameservers, Host Europe can publish the DKIM record. If DNS is elsewhere, copy the DKIM TXT record from KIS (`Produktverwaltung` → product → `Konfigurieren` → `Allgemeine Informationen`) into that DNS zone.

3. The visible From address and the envelope sender must both be on `unikmo.com`, otherwise Host Europe will not DKIM-sign the message.

4. After DNS propagates, send a test from `/admin` and confirm the received headers show `spf=pass` and `dkim=pass`.

## Alerts

Admin alerts are fire-and-forget. A mail failure is logged and does not change the user response. Contact and airline enquiries are stored before the alert is queued.

## Account verification

There is no public self-registration. Admin accounts are seeded. Partner accounts are created by an admin and stay unverified until the partner opens a magic link. That click marks the partner verified. Portal actions stay blocked until then.
