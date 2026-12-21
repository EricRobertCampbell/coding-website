# Findings

## Repository state

The workspace is not a git repository. It contains:

- `.agents/skills/helcim/` — Helcim payment skill and references
- `.ai/README.md` and `.ai/requirements/knowledge-cards.md`

There is no application code, package.json, test runner, README, ADR folder, or architecture docs. There is no `main` branch and no remote.

Local toolchain observed on 21 Dec 2026: Node v24.22.2, npm 11.19.1. `docker` and `psql` are not installed.

## Product sources

- `.ai/requirements/knowledge-cards.md`
- Agreed working text from the planning conversation, including later corrections
- Flashcard selector: `https://github.com/EricRobertCampbell/multiplication-table-flashcards/blob/main/script/utility.js` and `script/index.js`

## Flashcard algorithm

`Card` stores dated Yes/No results. Daily forgetting is `0.1`. Weighted successes and failures sum `(0.9 ** daysSinceReview)` for each matching result. `getSample()` draws `jStat.beta.sample(weightedSuccesses + 1, weightedFailures + 1)`. `getNewCard` in `index.js` picks the lowest sample.

This site keeps that Beta sample as `1/x`, then ranks by urgency `1 / (1/x × 1/2^successes)`. Successes are the current Yes streak since the last No.

## Stack research

- User rejected Next.js and Neon. Later working text picked React Router, Better Auth, Drizzle, and Supabase Postgres in Canada Central.
- `create-react-router@latest` is currently 8.5.5. The agreed working text named React Router v7. v7 remains installable as `create-react-router@7`.
- Better Auth documents React Router resource routes at `api/auth/*` and a Drizzle adapter via `@better-auth/drizzle-adapter`.
- HelcimPay.js must be initialized on the server. Localhost is unsupported for the live modal; hash verification and webhook HMAC can still be unit-tested.
- Helcim webhook URLs must be HTTPS and must not contain the word `helcim`.

## Constraints

- No Supabase URL or Helcim keys are present. Local development and tests need a Postgres stand-in that does not require Docker.
- Payments cannot complete a live HelcimPay.js session on localhost.
- implement-feature expects a git repo, a `main` branch, and a pull request. Those do not exist yet.
- User commit rules and the runthrough delivery steps both apply: commits happen because `/runthrough-feature` requested the implement-feature delivery path.

## Potential problems

- A greenfield scaffold plus auth, study, classes, curriculum, and payments is large. Behaviour that can hide a regression still needs adjacent tests first.
- Random Beta samples make scheduler tests flaky unless the sampler is injected.
- “Stages” and “course” were not defined in the user’s words. The plan records assumptions.
- Live payment and hosted Supabase cannot be verified without credentials.
