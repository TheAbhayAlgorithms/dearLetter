# Dear Later (`dearLetter`)

Next.js, TypeScript, and PostgreSQL service for sealed, future-dated letters.

## Key Features

- **Sealed Future-Dated Letters**: Create and schedule letters for future delivery (`/api/letters`, `/api/delivery/run`).
- **Magic-Link Sign-In**: Passwordless verification tokens via `/api/auth/signin` and `/api/auth/verify/[token]`.
- **PDF Generation & Email Delivery**: Generates PDFs with `pdf-lib` + `@pdf-lib/fontkit` and delivers emails via Resend.

## Tech Stack

- **Framework**: Next.js 16.5 (App Router), React 19, TypeScript 5, Tailwind CSS v4
- **Database & Validation**: PostgreSQL (`pg`), Zod v4
- **Email & PDF**: `resend`, `pdf-lib`, `@pdf-lib/fontkit`

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL (or Docker via `compose.yaml`)
- Resend API key

## Installation & Running

```bash
git clone https://github.com/TheAbhayAlgorithms/dearLetter.git
cd dearLetter
npm install
cp .env.example .env.local
docker compose up -d postgres
npm run db:migrate
npm run dev
```

Available scripts in `package.json`:

- `npm run dev` — Start development server
- `npm run build` — Run `prebuild` (`npm run lint && npm test`) and `next build`
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run tests (`tsx --test tests/*.test.ts`)
- `npm run db:migrate` — Run database migrations (`tsx scripts/migrate.ts`)
- `npm run smoke` — Run smoke script (`tsx scripts/smoke.ts`)

## Environment Variables

See `.env.example`:

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string |
| `APP_URL` | Base application URL (defaults to `http://localhost:3000`) |
| `SESSION_SECRET` | Secret for signing/verifying auth sessions |
| `RESEND_API_KEY` | Resend API key for magic links and letter delivery |
| `CRON_SECRET` | Bearer secret protecting `/api/delivery/run` |

## Tests

```bash
npm test
```

## Folder Structure

```text
.
├── app/            # Next.js App Router pages, API routes, sitemap, robots
├── lib/            # Database, email, PDF, and auth helpers
├── migrations/     # SQL schema migrations
├── scripts/        # migrate.ts and smoke.ts
├── tests/          # tsx test suite
├── compose.yaml    # Local PostgreSQL container
└── .env.example    # Environment variable template
```

## Contributing

1. Fork the repository and create a feature branch.
2. Run `npm run lint`, `npm test`, and `npm run build` before opening a pull request.
