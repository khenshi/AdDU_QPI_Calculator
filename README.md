# AdDU QPI Calculator

An independent academic tracking app for Ateneo de Davao University students. Track curriculum or custom subjects in Grades (`/calculator`), view QPI and honors estimates in Dashboard, and explore targets and inline grade predictions in Predict (`/predict`). Shared sticky navigation keeps all three pages accessible beneath the main header. Google sign-in enables cloud progress; guest progress stays in browser storage. Targets and predicted grades remain separate from actual grades and survive client-side navigation, but reset on a full reload; they are not cloud-saved goals.

## Academic rules

Pages truncate QPI to two decimal places without rounding up; calculations and honors comparisons retain four-decimal precision. For example, 3.6950 displays as 3.69 and remains Dean's List.

Blank and No Grade contribute zero points but retain their units. WP, ASF, and NSTP are excluded from QPI and the 15-unit semester honors minimum. Every entered retake attempt counts. QPI is rounded to four decimals; 3.6950 is Dean's List. Included-course F/FD blocks honors estimates; ASF/NSTP F/FD shows a possible-disqualification warning. Graduation honors are estimates: residency and other University disqualifications are not tracked.

Approved requirements and verification evidence are in [docs/current.md](docs/current.md). This is not an official University system.

## Architecture

Next.js App Router, React, TypeScript, Tailwind, Zustand, NextAuth, and PostgreSQL through Prisma. `src/lib/academic.ts` owns calculations independently of UI and persistence. `src/lib/progress.ts` normalizes records; validated requests save subject snapshots through an owner-scoped transaction. Curriculum JSON is the maintained source; database catalog synchronization preserves identities. The entry point is `src/app/page.tsx`.

## Setup

Use Node.js 22.18 or newer for native TypeScript tests/scripts. Install with `npm ci`. Configure an uncommitted `.env`:

```dotenv
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=replace-with-a-random-secret
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
UPSTASH_REDIS_REST_URL=your-upstash-rest-url
UPSTASH_REDIS_REST_TOKEN=your-upstash-rest-token
```

Register `/api/auth/callback/google` on your configured origin as the Google OAuth callback. Cloud saves require PostgreSQL and Upstash. Never expose secrets as client environment variables. The current production PostgreSQL adapter expects TLS; confirm provider connection requirements before deployment.

```bash
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

`npm run normalize` updates curriculum data; review changes before seeding. Seeding shares runtime normalization, including Summer as semester 3, and upserts existing catalogs. Removed catalog links remain to protect progress; cleanup requires a separate migration.

## Verification

```bash
npm test
npm run lint
npx tsc --noEmit --incremental false
npm run build
```

The database test skips unless `TEST_DATABASE_URL` points to a disposable localhost PostgreSQL database named `qpi_test`. Apply migrations there first, then run `TEST_DATABASE_URL=... node --test tests/database.test.mjs`. It seeds twice, creates test users, verifies stable identities and ownership isolation, and removes its users. Never use production.

## Deployment and rollback

The migration chain includes a guarded baseline for previously missing authentication/progress tables. Before applying it to an existing deployment, back up the database, inspect migration history and table definitions, and test against a restored copy. `CREATE TABLE IF NOT EXISTS` does not repair divergent schemas. No production migration has been executed by this implementation.

Roll out server and client together; old open clients can still submit full snapshots and overwrite newer edits. Reload clients during release. Local/cloud disagreements pause saving and offer a choice; a browser backup preserves both versions. Choosing local requires an explicit cloud save. Failed saves retain browser edits.

`/simulator` redirects to `/dashboard`; scenario APIs and UI are removed. Scenario database tables and browser keys remain untouched. Rolling back application code can restore access to retained data; do not drop tables or clear scenario keys. Progress snapshots retain custom names, units, terms, and separate attempts. Plan database rollback from a deployment backup, not by deleting new progress.
