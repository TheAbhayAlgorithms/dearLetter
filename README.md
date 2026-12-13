# Dear Later

Dear Later is a Next.js, TypeScript and PostgreSQL service for sealed, future-dated letters.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`
3. Provision PostgreSQL and run `psql "$DATABASE_URL" -f migrations/001_initial.sql`
4. Configure a Resend API key and the sending subdomain
5. Start the app: `npm run dev`

For a local PostgreSQL container:

```bash
docker compose up -d postgres
npm run db:migrate
```

Set `DATABASE_URL=postgresql://dear_later:local-development-only@localhost:5432/dear_later`.

## Environment

- `DATABASE_URL`: PostgreSQL connection string
- `LETTER_MASTER_KEY`: secret used to protect per-letter data keys
- `SESSION_SECRET`: secret used to sign passwordless sign-in sessions
- `RESEND_API_KEY`: transactional email provider key
- `EMAIL_FROM`: sender address on the dedicated letters subdomain
- `APP_URL`: public application URL

## Delivery

Run `POST /api/delivery/run` every five minutes through a platform cron or worker. The
database query uses `FOR UPDATE SKIP LOCKED`; the letter idempotency key and status transitions
prevent duplicate sends across workers.

Configure provider delivery and bounce webhooks to update `delivery_events`. Never silently
discard a hard bounce: keep the letter, try the backup email and let the owner update the address.

Set `CRON_SECRET` and send `Authorization: Bearer <CRON_SECRET>` from external cron.
Monitor `GET /api/delivery/health`; it fails unless the worker ran within 15 minutes.

## DNS and email

Send from `letters.yourdomain.com`. Configure SPF, DKIM and DMARC, warm the subdomain,
test inbox placement across major providers, and keep domain registration renewed.

## Deployment checklist

Before accepting letters in production:

- Set every value in `.env.example` in the deployment platform; never commit `.env.local`
- Run `npm run db:migrate` against the production database
- Generate `LETTER_MASTER_KEY` and `SESSION_SECRET` as separate high-entropy secrets
- Configure the dedicated sender domain, SPF, DKIM, DMARC and provider webhooks
- Configure the cron route with `Authorization: Bearer <CRON_SECRET>` every five minutes
- Alert on `/api/delivery/health` for any 503 response or five-minute heartbeat gap
- Configure cross-region database and key backups, then record restore-test dates

## Backups

Take daily encrypted PostgreSQL backups in a second region. Restore to an isolated
environment every quarter and verify that both letter ciphertext and key material remain
recoverable. Keep key material in a separate KMS or secret-manager backup.

## Tests

Run `npm test` for scheduling and encryption tests. Run `npm run lint` and `npm run build`
before deployment.
