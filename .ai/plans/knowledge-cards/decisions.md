# Decisions

Recorded during `/runthrough-feature` on 21 Dec 2026. Requirements were written first because the request was still product language.

## Decision: run requirements before planning

- **Choice:** Write `.ai/requirements/knowledge-cards.md`, then continue.
- **Alternatives:** Plan directly from chat notes.
- **Why:** `/runthrough-feature` says to run requirements when the request is still product language.

## Decision: React Router 7

- **Choice:** Scaffold React Router v7 framework mode.
- **Alternatives:** React Router 8, TanStack Start, SvelteKit.
- **Why:** The agreed working text named React Router v7. v8 is newer, but the accepted text is the smaller change.

## Decision: PGlite when `DATABASE_URL` is unset

- **Choice:** Use Drizzle against PGlite for local development and tests. Use `DATABASE_URL` for Supabase Postgres when it is set.
- **Alternatives:** Require Docker Postgres; require a live Supabase project.
- **Why:** Docker and `psql` are not installed, and no Supabase credentials were provided. PGlite keeps a Postgres dialect without blocking the study loop.

## Decision: unseen new-card boost

- **Choice:** Add `+1` urgency for each calendar day a granted new card remains unseen. Do not rewrite stored `1/x`.
- **Alternatives:** Multiply urgency; temporarily raise stored `1/x`; force new cards to the front.
- **Why:** This was the proposed boost the user called roughly correct. It raises the chance new cards appear without changing the Beta model.

## Assumption: 400 is the older-card default cap

- **Choice:** Default older-card cap is 400 per day. Default new-card grant remains 20.
- **Alternatives:** Treat 400 as a second new-card cap.
- **Why:** Later corrections separated 20 new cards from older cards chosen by the scheduler. The user called this reading roughly correct.

## Assumption: minor public name format

- **Choice:** Public comparison shows a minor as first initial and last initial, for example `E. C.` If only one name part exists, show the first initial and `*`.
- **Alternatives:** `Anonymous`; a generated alias; first name only.
- **Why:** The requirement asks for an anonymized version of their name, not a blank replacement.

## Assumption: stages

- **Choice:** Stages are feature stages: `comparison`, `curriculum`, and `payments`. Admin can enable or disable them site-wide. A public user can turn an enabled stage on or off for their own account, and nothing else.
- **Alternatives:** Curriculum grade stages only; teacher-controlled study stages.
- **Why:** The user said the site works without a teacher and public users can turn stages on and off, and nothing else.

## Assumption: course means stack

- **Choice:** Per-course caps apply per stack.
- **Alternatives:** Per curriculum; per class.
- **Why:** The learner studies stacks, and no other course object was defined.

## Assumption: payment is optional

- **Choice:** Study works without payment. Checkout charges `PAYMENT_AMOUNT_CAD` when that value and Helcim credentials are set. If either is missing, the payment page says payment is unavailable.
- **Alternatives:** Invent a price; gate study behind payment.
- **Why:** The user said people may pay. They did not set a price or a paywall.

## Assumption: class names versus public names

- **Choice:** Class comparison shows class display names to members of that class. Global comparison anonymizes minors.
- **Alternatives:** Anonymize minors in class comparison too.
- **Why:** The requirement limits anonymized names to public appearance.

## Assumption: day boundary

- **Choice:** A calendar day is Alberta local time, computed from Mountain Standard Time and Mountain Daylight Time rather than the host `America/Edmonton` zone.
- **Alternatives:** Trust `Intl` with `America/Edmonton`; use UTC.
- **Why:** The curriculum example is Alberta. On this machine, `America/Edmonton` reports Mountain Daylight Time in December, while `America/Denver` correctly reports standard time. Computing the Alberta offset keeps the day boundary stable.

## Assumption: initial admin

- **Choice:** If `ADMIN_EMAIL` matches a signing-up account, that account is admin. Otherwise the first account becomes admin.
- **Alternatives:** Manual SQL only.
- **Why:** The empty site needs one operator.

## Assumption: local media files

- **Choice:** Store uploaded images and audio under `uploads/` and serve them through an authenticated route. Supabase Storage can replace this later.
- **Alternatives:** Require Supabase Storage credentials now.
- **Why:** No storage credentials were provided. Local files unblock card creation.

## Assumption: latent stats use the Beta mean

- **Choice:** Latent stats show `(weightedSuccesses + 1) / (weightedSuccesses + weightedFailures + 2)`. Scheduling still uses a random Beta sample.
- **Alternatives:** Show one random sample on the stats page.
- **Why:** A stats page should not change on refresh.

## Decision: git delivery without a remote

- **Choice:** Initialize git, create `main`, implement on `cursor/knowledge-cards`, and commit. Open a pull request only if a remote exists.
- **Alternatives:** Skip git; invent a GitHub remote.
- **Why:** The workspace is not a repo and has no remote. A pull request cannot be opened without one.

## Decision: comparison rank metric

- **Choice:** Rank learners by mean latent success across studied cards, highest first.
- **Alternatives:** Rank by cards studied today; rank by Yes streak totals.
- **Why:** Plan review found no rank metric. Latent success is already the site’s knowledge estimate.

## Decision: card sets

- **Choice:** A card set is a named group of cards inside a stack. Cards, card sets, and stacks can link to outcomes. The stack lists the union of those outcomes.
- **Alternatives:** Treat a stack as the only set.
- **Why:** Requirement 6 names a card, a set of cards, or a stack.

## Decision: invite links without email

- **Choice:** Teachers and admins create copyable invite links.
- **Alternatives:** Require Resend or another mailer before invites work.
- **Why:** No email credentials were provided, and invites are required.

## Decision: urgency formula that matches the approved direction

- **Choice:** Rank by highest urgency, with `urgency = (1 / (1/x)) × (1/2^successes)`, plus the unseen-day boost. `1/x` remains the Beta sample.
- **Alternatives:** Use the written formula `1 / (1/x × 1/2^successes)` and pick the highest value; pick the lowest written urgency.
- **Why:** The user approved urgency ranking because a longer Yes streak should make a card less likely, and weak cards should stay urgent. The written inverse raises urgency as the streak grows, which would make a long streak more likely. Multiplying by `1/2^successes` after inverting `1/x` keeps both approved directions.

## Decision: local Beta sampler

- **Choice:** Implement Beta sampling in TypeScript and inject the RNG in tests.
- **Alternatives:** Depend on `jStat`, as the flashcard app does.
- **Why:** The site is TypeScript throughout, and tests need a deterministic sampler.
