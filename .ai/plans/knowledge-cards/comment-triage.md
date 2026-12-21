# Comment triage

## Summary

- Address: 1, 2, 3, 4, 5, 6
- Band-aid: 7
- Defer: 8, 9
- Ignore: 10

## Items

### 1. Class members could not open assigned private stacks

- **Source:** finding #1
- **Severity:** S2 — High
- **Likelihood:** L1 — Probable
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Stack and media loaders ignored class assignment.

### 2. Signup did not persist the minor flag

- **Source:** finding #2
- **Severity:** S2 — High
- **Likelihood:** L1 — Probable
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Public comparison depends on that flag.

### 3. New cards created after login were not granted

- **Source:** finding #3
- **Severity:** S2 — High
- **Likelihood:** L1 — Probable
- **Effort:** E2 — Moderate
- **Disposition:** address
- **Rationale:** The first login often happens before any cards exist.

### 4. Stage toggles were not enforced

- **Source:** finding #4
- **Severity:** S2 — High
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Public users are supposed to turn stages on and off.

### 5. Webhook could mark the wrong payment paid

- **Source:** finding #5
- **Severity:** S1 — Critical
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** Marking the first pending payment is unsafe. The handler now only verifies the signature.

### 6. Production could start with the development auth secret

- **Source:** finding #6
- **Severity:** S2 — High
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** address
- **Rationale:** A missing production secret is a session risk.

### 7. Card-set outcome linking had no form

- **Source:** finding #7
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E1 — Small
- **Disposition:** band-aid
- **Rationale:** Added the missing link-set form.
- **Suggested follow-up:** Add a dedicated card-set page if sets become a primary editing surface.

### 8. Live HelcimPay.js modal is not rendered

- **Source:** finding #8
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E2 — Moderate
- **Disposition:** defer
- **Rationale:** HelcimPay.js needs HTTPS and merchant credentials that are not available locally.
- **Suggested follow-up:** Render the modal and verify the checkout hash on the deployed host.

### 9. Study-day grant top-up has no adjacent server test

- **Source:** finding #9
- **Severity:** S3 — Medium
- **Likelihood:** L2 — Occasional
- **Effort:** E2 — Moderate
- **Disposition:** defer
- **Rationale:** The pure grant helper is tested. The database top-up path was checked in the browser.
- **Suggested follow-up:** Add a PGlite integration test for grant top-up and stale grants.

### 10. React Router v8 future-flag warnings

- **Source:** finding #10
- **Severity:** S4 — Low
- **Likelihood:** L3 — Unlikely
- **Effort:** E1 — Small
- **Disposition:** ignore
- **Rationale:** The agreed stack is React Router v7. The warnings do not change current behaviour.
