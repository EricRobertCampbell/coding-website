# Verification

## Commands

- `npm test` — 9 files, 29 tests passed on 21 Dec 2026
- `npm run typecheck` — passed
- `npm run build` — passed

## Browser

Dev server at `http://localhost:5173/`.

- Intro page showed signup and login.
- Signup created the first account, which became admin, and the home page showed a 20-card grant.
- Created public stack `Alberta classification`, added a card linked to classification 3.1, and the stack listed that outcome.
- Study setup accepted the stack and caps.
- Review showed the front and back. A Yes grade updated latent stats to 89%.
- Global comparison showed `1. Eric Campbell — 89%`.
- Curriculum page listed Alberta programming classification 3.1.
- Pay page said payment is unavailable without a price and Helcim credentials, and study still works.

## Not verified

- Live Supabase Postgres
- Live HelcimPay.js checkout, which needs HTTPS and merchant credentials
- Image and sound upload in the browser
- Invite acceptance with a second account
