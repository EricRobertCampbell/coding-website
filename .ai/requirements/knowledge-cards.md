# Requirements

## Objective

Build a bright, cheerful TypeScript knowledge-card website in the Anki outline, with the scheduling, roles, comparison, curriculum, and payment rules agreed in this project.

## Background

The workspace currently contains only Helcim agent skills. There is no application, database schema, or existing study UI.

Affected people:

- A public learner who can sign up directly or accept an invite, study, and create private or public stacks.
- A teacher who controls a set of classes.
- An admin who controls the whole site.
- A parent, teacher, or school that may pay for one person or a group.
- A minor whose public comparison name must be anonymized.

Workflows: introductory visit, login, latent-stats page, study-intention and caps, Anki-style card creation and review, class comparison, curriculum linking, and optional CAD payment.

The card selector must follow [multiplication-table-flashcards `utility.js`](https://github.com/EricRobertCampbell/multiplication-table-flashcards/blob/main/script/utility.js): each review is a dated Yes or No, history decays by 10% per day, and `1/x` is a Beta sample of estimated correctness. This site then applies `1/x * 1/2^successes` and ranks by urgency.

## Functional Requirements

1. **Requested.** The site is a knowledge-card website outlined like Anki, with the alterations in this specification.
2. **Requested.** The whole codebase is TypeScript.
3. **Requested.** The site is bright and cheerful.
4. **Requested.** The site is generally open: a person can log in directly, and a person can be invited.
5. **Requested.** Each stack is private or public. A public user may create either kind.
6. **Requested.** A card, a set of cards, or a stack may link to a curriculum or to a specific part of one. The example is classification 3.1 of the Alberta programming curriculum.
7. **Requested.** Each stack lists which parts of which outcomes it targets.
8. **Requested.** Roles are Admin, Teacher, and Public. Admin controls everything. Teacher controls everything within a set of classes. Public controls little.
9. **Requested.** The site works without a teacher. Public users can turn stages on and off, and nothing else.
10. **Requested.** A learner can compare themselves to others in the class, to no one, or globally. Comparison is an email list first, then ranks.
11. **Requested.** A minor appears in public comparison only as an anonymized version of their name.
12. **Requested.** Card creation follows the Anki paradigm and flow. Cards can use text, images, and sound.
13. **Requested.** The first visit shows introductory text, then login.
14. **Requested.** After login, the learner sees an introductory page with latent stats.
15. **Requested.** The learner is then given options for what to study with the most intention.
16. **Requested.** The learner can set caps for new cards and older cards, per day and per course.
17. **Requested.** Card control uses the same function as multiplication-table-flashcards, then applies `1/x * 1/2^successes` after each presentation.
18. **Requested.** `1/x` is the probability the card is correct. Successes are the current Yes count since the last No.
19. **Requested.** Cards are ranked by urgency `1 / (1/x × 1/2^successes)`. A longer Yes streak makes a card less likely to appear. A No resets that card’s Yes streak to 0.
20. **Requested.** A new day leaves every card’s stored state unchanged.
21. **Requested.** Each logged-in day is worth 20 new cards.
22. **Requested.** Older cards enter the schedule only when the scheduler selects them, with a default cap of 400.
23. **Requested.** Caps apply to both new cards and older cards, per day and per course.
24. **Requested.** A missed day grants no new cards. A second login the same day does not grant another 20. Unused new cards do not carry forward.
25. **Requested.** A new day raises the chance that new cards appear, because a new card’s `1/x` sits near 0.5 and weak older cards can crowd it out.
26. **Requested.** A learner, parent, teacher, or school may pay, for one person or for a whole group.
27. **Requested.** Payments use a Calgary-based processor. Helcim is the current pick.
28. **Requested.** The app is not Next.js. The database is Supabase Postgres in Canada Central. Login is Better Auth, with users stored in that database.
29. **Implied.** A learner can review a due card by seeing the front, revealing the back, and grading Yes or No.
30. **Implied.** Private stacks are visible to their owner. Public stacks can be found and studied by other signed-in users.
31. **Implied.** A teacher can create classes, invite learners, and assign stacks to those classes.
32. **Implied.** Invite acceptance creates or attaches an account and class membership.
33. **Implied.** Latent stats are the model’s estimated chance of being correct, derived from the same Beta history used for `1/x`.
34. **Implied.** Study intention selects which stacks or courses the learner wants to work on now.
35. **Implied.** A course, for caps, is a stack the learner is studying.
36. **Implied.** GST on a Canadian sale is computed by this site, charged as part of the CAD amount, and is the merchant’s remittance responsibility.
37. **Implied.** Card images and sound are stored and played back during review.
38. **Implied.** Authorization checks run on the server for stack, class, comparison, and admin actions.

## Non-functional Requirements

1. **Requested.** TypeScript throughout.
2. **Requested.** Not Next.js. Not Neon.
3. **Requested.** Supabase Postgres in Canada Central (`ca-central-1`).
4. **Requested.** App host location is unconstrained.
5. **Implied.** Secrets such as database URLs, auth secrets, and Helcim tokens stay on the server.
6. **Implied.** The study loop remains usable when payment credentials are not configured.
7. **Implied.** User-facing errors say what went wrong and what the person can do next.
8. **Implied.** Interactive study and form controls are usable by keyboard and have accessible names.

## Business Rules

1. A new card with no history has a Beta sample near 0.5.
2. Daily forgetting is 0.1, so a review’s weight is `0.9^days` since that review, matching the flashcard app.
3. `1/x` for scheduling is the Thompson / Beta sample, not a rewritten stored probability.
4. Yes streak is per user and card. A No sets it to 0. A new calendar day does not change it.
5. The default new-card grant is 20 per logged-in calendar day. The default older-card cap is 400 per day.
6. Caps may be lowered or raised by the learner, within admin-set bounds if an admin later sets them. Until then, the learner’s own caps apply, defaulting to 20 and 400.
7. A public user may toggle stages and may not use teacher or admin controls.
8. Comparison shows emails and ranks, with the ranked list first. A minor’s public comparison entry is anonymized and does not show the email. Class comparison may show class emails to members of that class.
9. Anyone named in requirement 26 may pay for one person or a group.
10. The site can be used without a teacher and without a payment.

## Acceptance Criteria

1. A visitor sees introductory text, then can sign up or log in, including from an invite link.
2. After login, the learner sees latent stats, then can choose study intention and set new-card and older-card caps per day and per course.
3. A learner can create a stack as private or public, add cards with text, and attach an image or sound file.
4. Review shows the front, reveals the back, and records Yes or No.
5. After a Yes, that card’s streak increases by 1. After a No, that card’s streak is 0. The next card is the eligible card with the highest urgency.
6. Urgency uses a Beta sample with `Beta(weightedSuccesses + 1, weightedFailures + 1)` and daily forgetting 0.1, then `urgency = 1 / (sample × 1/2^streak)`.
7. Crossing into a new calendar day does not change stored streaks or review history.
8. The first login of a calendar day grants 20 new cards. A second login that day grants none. A missed day grants none. Unused new cards do not carry forward.
9. Older cards appear only when selected by the scheduler, and no more than the older-card cap are studied in a day.
10. Per-course caps limit new and older cards for that stack.
11. A public stack can be linked to a curriculum outcome such as classification 3.1, and the stack lists the outcomes it targets.
12. Comparison can be set to class, none, or global, and shows emails and ranks with the list first. A minor in global comparison appears under an anonymized name.
13. A public user can toggle stages and cannot open teacher or admin controls.
14. A teacher can manage only their classes. An admin can manage users, classes, stacks, and stages.
15. A payer can start a CAD checkout for one person or a group when Helcim credentials are present. Card data is collected by HelcimPay.js, not by this site’s forms.
16. `npm run test` covers scheduling, daily grants, caps, anonymization, and authorization rules. `npm run build` succeeds.

## Edge Cases

1. A brand-new card has no reviews. Weighted successes and failures are 0, so the Beta is `Beta(1, 1)`.
2. A card with a long Yes streak can still appear if its sampled `1/x` is very low, because urgency uses both terms.
3. If every eligible card is exhausted for the day, the study screen says the day’s caps are finished and what the learner can do next.
4. If the learner has no stacks, the intention screen says so and points to creating or opening a stack.
5. An invite for an email that already has an account attaches that account to the class.
6. A private stack URL opened by another public user is refused.
7. A teacher opening another teacher’s class is refused.
8. Global comparison with no other learners shows the current learner only.
9. Payment initialize fails when Helcim is unconfigured; the page explains that payment is unavailable and that study still works.
10. A webhook with a bad signature is rejected and does not mark a payment paid.
11. Uploading a non-image or non-audio file is rejected with a next step.
12. A learner who sets a cap of 0 for new or older cards studies none of that kind that day.

## Out of Scope

1. Next.js, Neon, Stripe, and Supabase Auth as the login system.
2. Anki `.apkg` import and export.
3. School SSO.
4. District invoicing extras beyond paying for one person or a group.
5. In-person Helcim terminals.
6. Native mobile apps.
7. Suggested improvements below, until accepted.

## Suggested Improvements

1. **User experience.** Show the current Yes streak and estimated `1/x` on the latent-stats page so a learner can see why a card is or is not appearing.
2. **Technical.** Keep review history append-only so a mistaken grade can be inspected later without rewriting earlier results.
3. **User experience.** Let a teacher export class ranks as a simple table for report cards.
4. **Technical.** Store media in Supabase Storage in the same Canada Central project as the database, so card files and rows share one region.
5. **User experience.** Provide a printable invite code as well as a link, for classrooms that cannot open email.

## Open Questions

1. What exact daily boost should an unseen granted new card receive?
2. Is 400 the older-card default cap?
3. What anonymized public name format should a minor use?
4. What does “stages” mean: curriculum stages, feature flags, or both?
5. Is a price required before study, or is payment optional?
6. What CAD price should checkout charge?
7. Should class comparison show a minor’s real class display name?
8. Which timezone defines a “day”?

## Assumptions

1. **Assumption.** React Router v7 is the current app pick because the user rejected Next.js and later planning used React Router. This is a non-binding stack suggestion until implementation records it.
2. **Assumption.** Drizzle is the ORM. This is a non-binding suggestion.
3. **Assumption.** Helcim `.agents` skills already in the project remain the payment reference.
4. **Assumption.** “Per course” means per stack.
5. **Assumption.** Latent stats use the Beta mean `(successes+1) / (successes+failures+2)` so the stats page does not jump with each random sample.
6. **Assumption.** The first account, or an account matching `ADMIN_EMAIL`, can be the initial admin so the site can be operated.
7. **Non-binding suggestion.** DigitalOcean, Resend, Tailwind, and Toronto hosting appeared in earlier planning. The user said host location does not matter. These are not requirements.
