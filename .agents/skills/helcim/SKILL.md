---
name: helcim
description: Integrate, debug, or review Helcim payments for this knowledge-cards site. Use when working on HelcimPay.js checkout, Helcim.js tokenization, the v2 Payment API, customers, card-on-file, payment plans, subscriptions, invoices, GST line items, or Helcim webhooks. Also use when Helcim returns 400, 401, 404, CORS, Invalid card token, or Card is not verified.
---

# Helcim

This site takes CAD payments through Helcim. Skills live in `.agents/skills/`, following the Alberta Paleontological Society website layout.

Helcim does not publish an official `.agents` package. The reference notes in this skill come from the MIT-licensed community skill [MethodOneX/helcim-skill](https://github.com/MethodOneX/helcim-skill). Keep [LICENSE](LICENSE) with those notes. Always confirm a request body against Helcim's official Markdown docs before shipping.

## When to use this skill

Use it for checkout, saved cards, subscriptions, refunds, webhooks, or any Helcim error. Do not invent field names. Read the matching reference, then the official `.md` page.

## Read the docs as Markdown

`devdocs.helcim.com` HTML is JavaScript-rendered. Append `.md`:

- Index: `https://devdocs.helcim.com/llms.txt`
- Example: `https://devdocs.helcim.com/docs/initialize-helcimpayjs.md`
- Example: `https://devdocs.helcim.com/reference/purchase.md`

## References

Read the file that matches the task:

- [helcimpay-js.md](references/helcimpay-js.md) — hosted modal, initialize, render, hash check
- [helcim-js.md](references/helcim-js.md) — inline card fields and tokenize gotchas
- [payment-api.md](references/payment-api.md) — purchase, preauth, capture, refund, reverse, idempotency
- [customers-cards.md](references/customers-cards.md) — customers, card-on-file, default card
- [payment-plans.md](references/payment-plans.md) — recurring plan object
- [subscriptions.md](references/subscriptions.md) — subscribe, failed payments, dunning
- [invoice-api.md](references/invoice-api.md) — itemized invoices and tax lines
- [webhooks.md](references/webhooks.md) — HMAC verification and retries
- [errors.md](references/errors.md) — common error shapes
- [ach.md](references/ach.md) — bank / PAD, only if bank billing is in scope
- [payment-hardware.md](references/payment-hardware.md) — in-person terminals, not needed for this website

## Default path for this site

Prefer **HelcimPay.js**. Card data stays in Helcim's iframe (PCI SAQ-A). Initialize on the server. Never put the Helcim `api-token` in client code.

1. Server: `POST https://api.helcim.com/v2/helcim-pay/initialize` with header `api-token`.
2. Browser: load `https://secure.helcim.app/helcim-pay/services/start.js` and call `appendHelcimPayIframe(checkoutToken)`.
3. Browser: listen for `helcim-pay-js-${checkoutToken}` messages (`SUCCESS`, `ABORTED`, `HIDE`).
4. Server: verify `sha256(JSON.stringify(data) + secretToken)` against the returned `hash`.
5. Server: treat the payment as unpaid until that hash checks out and, for later events, until a verified webhook is processed.

Use Helcim.js only if the page needs unbranded inline card fields. That path is SAQ-A-EP and has extra SPA gotchas in [helcim-js.md](references/helcim-js.md).

## Recurring path

1. Create a payment plan (`payment-plans.md`). Create bodies are wrapped: `{ paymentPlans: [ {...} ] }`.
2. Capture a card and make it the customer's default. HelcimPay.js `verify` + `customerRequest` + `setAsDefaultPaymentMethod: "1"` does this in one initialize call.
3. Create the subscription (`subscriptions.md`). Bodies are wrapped: `{ subscriptions: [ {...} ] }`. Subscriptions bill the customer's **default** card.
4. Watch `cardTransaction` webhooks. Helcim does not run a full dunning schedule; retry declined payments with the Process-payment procedure after the cause is fixed.

## Secrets and PCI

- `api-token`, Helcim.js config secret, HelcimPay `secretToken`, and webhook `verifierToken` stay on the server.
- Never log full card numbers, CVV, tokens, or raw webhook secrets.
- Never send raw PAN/CVV through this app's server unless Helcim has approved full-card processing. Tokenize first.
- Payment API writes need an `idempotency-key` of 25–36 characters.

## GST

Helcim is the processor. This site remains merchant of record. Compute GST in the app, send tax on the invoice or HelcimPay `invoiceRequest`, charge the tax-inclusive CAD amount, and remit to the CRA. HelcimPay.js does not add tax by itself.

## Webhooks

- Deliver URL must be `https` and must not contain the word `helcim`.
- Verify HMAC-SHA256 over the **raw** body: `${webhook-id}.${webhook-timestamp}.${rawBody}` with the base64-decoded `verifierToken`.
- Ack `2xx` quickly. Helcim retries for about 10 hours, so handlers must be idempotent.
- The webhook body is only `{ id, type }`. Fetch `GET /card-transactions/{id}` for amount and status.

## Gotchas that waste time

- HelcimPay initialize from the browser fails CORS. Call it from the server.
- Production HelcimPay will not render unless checkout domains are whitelisted on the API Access Configuration.
- `checkoutToken` and `secretToken` expire after 60 minutes, or once the transaction processes.
- A fresh card token sent with a `customerCode` must already belong to that customer, or Helcim returns `Invalid card token`.
- Helcim.js Test Mode tokens are rejected by the production Payment API (`Card is not verified`).
- Helcim.js `helcimProcess()` submits the form and can wipe SPA state. See [helcim-js.md](references/helcim-js.md).
- Same card + name + amount within 5 minutes can decline as a suspected duplicate, even with a new idempotency key.
- Prefer reverse over refund while the card batch is still open.

## Workflow

1. Identify the payment task: one-time checkout, save card, subscribe, refund, or webhook.
2. Read the matching reference in this skill.
3. Confirm the request schema on the official Helcim `.md` page.
4. Keep secrets on the server and card entry in HelcimPay.js unless the task requires Helcim.js.
5. After a UI payment change, exercise checkout in the browser when browser tools are available. HelcimPay.js needs HTTPS; localhost is unsupported, so use a tunnel for a live modal test.
