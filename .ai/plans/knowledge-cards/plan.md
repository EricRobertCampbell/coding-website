# Plan

Status: Implementing

Approved 21 Dec 2026 by `/runthrough-feature` after a non-blocking plan review. Implementation started the same day.

## Objective

Ship a TypeScript knowledge-card site that matches `.ai/requirements/knowledge-cards.md`, including auth, stacks, Anki-style review, urgency scheduling, daily grants and caps, roles, comparison, curriculum links, and optional Helcim checkout.

## Scope

- React Router v7 app in TypeScript
- Better Auth email/password signup, login, and invite acceptance
- Roles: admin, teacher, public
- Private and public stacks; cards with text, image, and sound
- Scheduler using the flashcard Beta sample, streak multiplier, urgency ranking, and unseen-card boost
- Daily grant of 20 new cards and older-card default cap of 400, with per-day and per-stack caps
- Learner path: intro text, login, latent stats, study intention, caps, review
- Classes, copyable invite links, comparison modes, minor anonymization
- Curriculum outcome links and stack outcome lists
- Feature stages
- HelcimPay.js initialize, hash check, GST, and webhook verification when credentials exist
- Payment coverage for one person or a group, with payer type learner, parent, teacher, or school
- Vitest coverage for behaviour that can regress

## Out of scope

- Next.js, Neon, Stripe, Supabase Auth
- Anki package import
- School SSO
- Live Helcim checkout on localhost
- Suggested improvements that were not accepted
- Opening a pull request when no git remote exists

## Architectural approach

Greenfield React Router v7 framework app.

- `app/lib/scheduler.ts` owns forgetting, a local Beta sampler, streak, urgency, boost, and next-card choice. The sampler and RNG are injected so tests are deterministic. Do not add `jStat` unless the local sampler fails its tests.
- Comparison rank is the learner’s mean latent success across studied cards, highest first.
- `app/lib/study-day.ts` owns America/Edmonton day keys, grants, and caps.
- `app/lib/access.ts` owns role and stack visibility checks.
- `app/lib/anonymize.ts` owns public minor names.
- `app/lib/helcim.ts` owns initialize payloads, hash checks, GST, and webhook HMAC.
- Drizzle schema covers auth tables plus profiles, stacks, cards, reviews, study days, classes, invites, outcomes, stages, and payments.
- `app/db/client.ts` uses Postgres when `DATABASE_URL` is set, otherwise PGlite.
- Routes are React Router loaders and actions. Auth is mounted at `/api/auth/*`.
- UI is server-rendered React with a bright, cheerful layout and labelled forms.

## Affected areas

The repository has no existing pages. New areas:

- App shell, intro, login, signup, invite
- Home with latent stats, intention, and caps
- Stacks, card editor, review
- Classes, comparison, curriculum, stages
- Payments and Helcim webhook
- Media upload and serving

## Affected files and modules

New project files, including:

- `package.json`, Vite, React Router, TypeScript, Vitest, Tailwind
- `app/lib/*.ts` and adjacent `*.test.ts`
- `app/db/schema.ts`, `app/db/client.ts`
- `app/lib/auth.server.ts`
- `app/routes.ts` and route modules
- `app/app.css`
- `README.md`, `.env.example`, `.gitignore`

## Content / schema changes

New Drizzle tables:

- Better Auth `user`, `session`, `account`, `verification`
- `profile`: role, display name, birth year or minor flag, comparison mode, stage toggles, caps
- `stack`, `card_set`, `card`, `card_media`, `review`, `card_state`
- `study_day`, `study_day_stack`
- `class`, `class_member`, `class_stack`, `invite`
- `curriculum`, `outcome`, `stack_outcome`, `card_set_outcome`, `card_outcome`
- `stage`, `payment`, `payment_coverage`

A stack’s outcome list is the union of stack, card-set, and card links.

## API changes

- `/api/auth/*` Better Auth handler
- `/api/payments/webhook` Helcim webhook, path avoids the word `helcim`
- Media upload action and media file loader
- HelcimPay initialize action

## UI changes

- Intro, login, signup, invite
- Latent stats and study setup
- Stack list and editor
- Review: front, reveal, Yes, No
- Classes, comparison, curriculum, stages, admin
- Payment page

## Testing strategy

TDD for behaviour modules:

1. Write adjacent failing Vitest tests.
2. Run `npm test` and confirm failure.
3. Implement until green.

Cover scheduler, study day, access, anonymize, GST/hash/HMAC, and caps. UI routes get a production build check and a browser pass of the learner path.

## Migration and backwards compatibility

No existing data. Schema is created on startup for PGlite. Check in a SQL migration for Supabase Postgres.

## Security considerations

- Server-side authorization on every private stack, class, and admin action
- Helcim secrets stay on the server
- Webhook HMAC over the raw body
- Payment stays unpaid until hash or webhook verification
- Uploaded files limited to image and audio types
- User card HTML is not rendered as raw HTML

## Deployment considerations

- Production database: Supabase Postgres `ca-central-1`
- `BETTER_AUTH_SECRET`, `DATABASE_URL`, optional Helcim vars
- Day boundary America/Edmonton
- Host location unconstrained

## Open questions

Resolved in `decisions.md` for this runthrough. Remaining human items: live Supabase URL, Helcim keys, checkout price, and a git remote for the pull request.

## Assumptions

See `decisions.md`.

## Revisions

21 Dec 2026: Plan review found missing card sets, comparison rank, and group-payment coverage. Those items, invite links, a local Beta sampler, README, and a Postgres migration were added before implementation.
