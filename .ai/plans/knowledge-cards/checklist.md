# Checklist

## Tests

- [ ] Add failing Vitest coverage adjacent to `app/lib/scheduler.ts`
- [ ] Add failing Vitest coverage adjacent to `app/lib/study-day.ts`
- [ ] Add failing Vitest coverage adjacent to `app/lib/access.ts`
- [ ] Add failing Vitest coverage adjacent to `app/lib/anonymize.ts`
- [ ] Add failing Vitest coverage adjacent to `app/lib/helcim.ts`
- [ ] Add failing Vitest coverage for comparison ranking
- [ ] Add failing Vitest coverage for invite acceptance and payment coverage

## App foundation

- [ ] Scaffold React Router v7 TypeScript app without removing `.agents` or `.ai`
- [ ] Add Drizzle schema, PGlite/Postgres client, and Postgres migration
- [ ] Add `README.md` and `.env.example`
- [ ] Add Better Auth with email signup and login
- [ ] Add profile roles and initial admin rule

## Study loop

- [ ] Implement stacks, card sets, cards, image/sound upload, and Anki-style editor
- [ ] Implement review, Yes/No, streak, and urgency selection
- [ ] Implement daily grant, caps, latent stats, and study intention
- [ ] Implement learner path pages

## Roles, classes, curriculum

- [ ] Implement public, teacher, and admin authorization
- [ ] Implement classes, invites, and comparison modes
- [ ] Implement curriculum outcome links and stack outcome lists
- [ ] Implement feature stages

## Payments

- [ ] Implement optional Helcim checkout, GST, hash check, webhook verification, and one-person or group coverage

## Verification

- [ ] Run `npm test`
- [ ] Run `npm run build`
- [ ] Exercise the learner path in the browser

## Delivery

- [ ] Commit on `cursor/knowledge-cards` and open a pull request into `main` if a remote exists. Do not merge it.
