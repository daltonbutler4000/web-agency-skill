# Discovery: interview and brief

Goal: a one-to-two page brief the designer approves, good enough to direct research.

**There is one brief, and it is `PRODUCT.md`** at the project root: the file Impeccable reads before
every critique, audit and polish. Do not write a second brief anywhere else (no `agency/01-brief.md`);
two copies drift apart. The client interview or questionnaire is the source; `PRODUCT.md` is the
approved summary of it.

## Before asking anything

Read what already exists: the message, attached documents, the repository, `PRODUCT.md`,
the current site if there is one. Ask only for what is missing. Ask in batches of at most five
questions, most consequential first, and offer a suggested answer where you can infer one. Two
rounds is normally enough; state your assumptions rather than running a third.

## What the brief must answer

1. **The business:** what is offered, to whom, and what makes it different.
2. **The job of the site:** the single most important outcome (enquiry, booking, sale, sign-up,
   credibility) and how success will be recognised.
3. **Audience:** who visits, in what situation, on what device, knowing what already.
4. **Scope:** pages or sections, languages, features (forms, booking, shop, blog, search).
5. **Content:** what exists (copy, photography, video, logo, brand guidelines) and what must be
   created. Missing imagery is the most common cause of a weak result; settle it now.
6. **Brand and tone:** existing identity and its flexibility; three adjectives for how it should
   feel; sites the client likes or dislikes and why.
7. **Constraints:** stack or CMS already in use, integrations, hosting, accessibility or legal
   requirements, budget for licensed assets, deadline.
8. **Mode and involvement:** A or B, and which decisions the designer wants to see.

For a redesign, add: what works today and must stay, what is failing, and any data that shows it.

## Push back here

If the goal is vague ("look more modern"), the audience is "everyone", or the scope does not fit
the deadline, say so now and propose a sharper version. A weak brief costs more later.

## Keep the interview

Save each interview or questionnaire, dated, in `agency/interviews/` (for example
`agency/interviews/2026-01-15-kick-off.md`): the questions, the client's answers in their own words,
and the questions left unanswered. Every fact in the brief should trace back to one of these.

## Write the brief into `PRODUCT.md`

1. If Impeccable is installed, run `impeccable init` and give it the interview answers, so it writes
   `PRODUCT.md` in its own format without interviewing anyone again. Without Impeccable, write the
   same file by hand with these headings: Platform · Users · Product Purpose · Positioning ·
   Operating Context · Capabilities and Constraints · Brand Commitments.
2. Then add the agency's own sections to the same file, below Impeccable's: Goal and success measure
   (a number and a date) · Scope · Content and assets · Mode · Assumptions (explicitly marked) ·
   Open questions.
3. If `PRODUCT.md` already exists, update it; never start a second file.

## Checkpoint

Present `PRODUCT.md` and wait for approval. Approval commits to: the goal, the audience, the scope
and the mode. Log it in `agency/decisions.md`. Later changes to the brief go into `PRODUCT.md` too,
with a dated line in `decisions.md`.
