# web-agency-skill

**This repository is public.** Keep anything private out of it: no client names or details, no email addresses, no keys, no links to private repositories or private pages.

A personal Claude Code skill, `/web-agency`, that runs a website project from brief to launch (eleven stages, from discovery to launch) and hands each task to a specialist skill rather than copying their instructions. The owner is a designer, not a developer: explain in plain language.

## Where things are

- `web-agency/SKILL.md`: the process itself (modes, stages, checkpoints, rules).
- `web-agency/references/`: one file per stage, plus the default stack (`stack.md`), motion choices (`motion.md`), specialist routing (`specialists.md`), the owner's preferences (`preferences.md`, global taste only, never client data), bookmarked sites (`bookmarks.md`) and inspiration sources.
- `web-agency/scripts/` and `assets/`: screenshot capture and the local research board.
- `vendor/`: unmodified MIT copies of `visual-direction-research` and `wordpress-to-astro`, each with a `SOURCE.md` naming the reviewed upstream commit.
- `install.sh`: copies the skill into `~/.claude/skills/` and fetches the other specialists (Taste Skill, Emil Kowalski's animation skills, Claude SEO), each pinned to a reviewed tag and commit.
- `web-agency/README.md`: usage, the specialists table and how to update each one. Read it before changing anything.

## How it is used and "deployed"

There is no website. A change goes live for new sessions once it is pushed to `main`: cloud environments run `install.sh` in their setup script (which is why the repository is public), and a computer needs `git pull` and `bash install.sh` again. To update a pinned specialist, review the upstream change first, then change its tag and commit in `install.sh` (or re-copy into `vendor/` and update `SOURCE.md`).

## Where it stands (18 December 2026)

- Latest: one brief only (18 December): Discovery writes the brief straight into `PRODUCT.md`, the file Impeccable reads, from dated interviews in `agency/interviews/`; there is no `01-brief.md` any more. Before that: a fourth DESIGN.md source (awesome-design-md) and a `DESIGN.md` lint step in QA (18 December), the bookmarked-sites index and inspiration sources with an "inspire" mode (11 December), Claude SEO and WordPress-to-Astro as specialists (3 December), plain CSS with design tokens as the default for Astro sites, Lumos as an option (25 November).
- Only `main` remains on GitHub. Older working branches, including a separate concept website and the old published portfolio copy, are no longer here; the portfolio now lives in its own private repository.

## Open

- The specialists table in `web-agency/README.md` has a stray blank line before the Emil Kowalski row, which splits it in two when shown on GitHub.
- No automated check that `install.sh` still works against the pinned versions: try it in a fresh cloud session after changing a pin.

## Branches

- **Branch names (Dalton, 11 December 2026):** give every git branch a plain English name that says what it is for (e.g. `notes-calendar`), never a random one like `claude/xyz`. If a session starts on an auto-named branch, rename it before pushing.

## 30 December 2026

- Handover check: `one-brief-product-md` has one change already contained in `main`. Nothing is waiting.
