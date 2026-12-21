# AI development artifacts

Planning and requirements files for agent-assisted work on the knowledge-cards site live under `.ai/`.

## Paths

| Kind         | Path                                 |
| ------------ | ------------------------------------ |
| Requirements | `.ai/requirements/<feature-slug>.md` |
| Plans        | `.ai/plans/<feature-slug>/`          |

Typical plan directory contents:

- `findings.md` — research notes for a later agent
- `plan.md` — proposed approach and status
- `checklist.md` — verifiable tasks
- `decisions.md` — only when a non-obvious choice needs recording
- `plan-review.md` — written by `/review-plan`
- `verification.md` — commands and results during `/implement-feature`
- `comment-triage.md` — written by `/categorize-comments` when triage runs against that plan

Do not create empty placeholder files.

## Feature slug

Use a short kebab-case slug derived from the issue or feature name, for example `knowledge-cards`.

## Plan status

`plan.md` starts with a status line such as:

```markdown
Status: Draft
```

Allowed values, in order: `Draft` → `Reviewed` → `Approved` → `Implementing` → `Done`.

## Branches and pull requests

Implementation of a feature happens on a branch named `cursor/<brief-description>` when there is no GitHub issue, created from `main`. When the work is complete, open a pull request into `main` whose description states what changed and why. Leave that pull request open for review.
