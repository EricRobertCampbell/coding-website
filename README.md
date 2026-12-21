# Alacrity

A TypeScript knowledge-card site with Anki-style review, urgency scheduling, classes, curriculum links, and optional Helcim payments.

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

If `DATABASE_URL` is empty, the app uses a local PGlite database in `pglite/`. Set `DATABASE_URL` to a Supabase Postgres URL in Canada Central for hosted data.

The first account becomes admin unless `ADMIN_EMAIL` matches a later signup.

## Study rules

- Each logged-in Alberta day grants 20 new cards.
- Older cards enter only when the scheduler selects them, default cap 400.
- Cards rank by urgency from the flashcard Beta sample and the current Yes streak.
- A new day does not reset stored card state.
- The Tomorrow page lists cards with the chance each one appears the next day.

## Payments

Study works without payment. Set `PAYMENT_AMOUNT_CAD` and `HELCIM_API_TOKEN` to enable checkout. HelcimPay.js needs HTTPS on a deployed host.

## Checks

```bash
npm test
npm run build
```
