# Checklist

## Tests

- [x] Add failing Vitest coverage adjacent to `app/lib/scheduler.ts`
- [x] Add failing Vitest coverage adjacent to `app/lib/study-day.ts`
- [x] Add failing Vitest coverage adjacent to `app/lib/access.ts`
- [x] Add failing Vitest coverage adjacent to `app/lib/anonymize.ts`
- [x] Add failing Vitest coverage adjacent to `app/lib/helcim.ts`
- [x] Add failing Vitest coverage for comparison ranking
- [x] Add failing Vitest coverage for invite acceptance and payment coverage

## App foundation

- [x] Scaffold React Router v7 TypeScript app without removing `.agents` or `.ai`
- [x] Add Drizzle schema, PGlite/Postgres client, and Postgres migration
- [x] Add `README.md` and `.env.example`
- [x] Add Better Auth with email signup and login
- [x] Add profile roles and initial admin rule

## Study loop

- [x] Implement stacks, card sets, cards, image/sound upload, and Anki-style editor
- [x] Implement review, Yes/No, streak, and urgency selection
- [x] Implement daily grant, caps, latent stats, and study intention
- [x] Implement learner path pages

## Roles, classes, curriculum

- [x] Implement public, teacher, and admin authorization
- [x] Implement classes, invites, and comparison modes
- [x] Implement curriculum outcome links and stack outcome lists
- [x] Implement feature stages

## Payments

- [x] Implement optional Helcim checkout, GST, hash check, webhook verification, and one-person or group coverage

## Verification

- [x] Run `npm test`
- [x] Run `npm run build`
- [x] Exercise the learner path in the browser

## Delivery

- [ ] Commit on `cursor/knowledge-cards` and open a pull request into `main` if a remote exists. Do not merge it.
