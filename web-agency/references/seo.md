# SEO and WordPress migration

Two specialists sit outside the build stages: **Claude SEO** (`seo`, with `seo-*` sub-skills) and
**`wordpress-to-astro`**. Build-time SEO basics stay in [build.md](build.md) and
[quality-launch.md](quality-launch.md); these skills go further than a checklist.

## Claude SEO

Invoke through the Skill tool as `seo` with args, for example `audit https://example.com`.
`/seo` with no argument shows its menu; trust the installed skill over this list, since upstream
adds commands often.

| When | Command | Notes |
|---|---|---|
| Discovery or research on an existing site, or a competitor | `audit`, `page`, `technical`, `content` | Findings feed the brief and strategy. Say what was and was not measured. |
| Strategy for a new or rebuilt site | `plan <business-type>`, `cluster`, `content-brief` | Informs sitemap, page types and copy. Record in `agency/decisions.md`. |
| Build | `schema`, `sitemap`, `images`, `hreflang`, `local` | Generate or validate structured data and sitemaps for the pages being built. |
| QA, before go-live | `technical`, `schema`, `geo` | Run against the staging URL or the built site. Fix what is ours; list what is not. |
| After launch, or around a migration | `drift baseline` then `drift compare` | Baseline before the cutover, compare after. |
| AI search visibility | `geo`, `agentic` | Whether AI search can read, cite and trust the site. Treat scores as indicators, not guarantees. |

Rules:

- **Report, then fix.** An audit produces findings; changes to a client's site follow the normal
  approval gates. Never edit a live site from an audit.
- **Paid and keyed extensions stay off** unless the designer asks and supplies the key
  (DataForSEO, Ahrefs, SE Ranking, Profound, Firecrawl, image generation and others). They send
  URLs, domains or prompts to third parties and some cost money. Mention which one would help
  and why, then wait.
- **Google Search Console, GA4 and similar** need the client's own access. Ask; never assume it.
- Its Python runtime and Chromium are set up by `install.sh`. If a command says the runtime is
  missing, run `/seo doctor`, then `/seo setup` only with the designer's go-ahead.
- Findings the audit could not verify (no access, blocked fetch, JavaScript-only content) are
  reported as not checked, never as passed.

## WordPress to Astro migration

`wordpress-to-astro` crawls the public site and rebuilds it in Astro with **identical rendered
HTML**, so the cutover has zero SEO impact. It is a faithful move, not a redesign.

Before invoking it:

1. **Approval.** Moving an existing site to another framework needs the designer's approval
   ([stack.md](stack.md)). Record the reason and approval in `agency/decisions.md`.
2. **Authorisation.** Confirm the client owns or has authorised work on the domain. The skill
   crawls the live site.
3. **Crawler name.** The skill sends a User-Agent that names the person running it. Do not take
   the designer's name or email from the session. Ask once which name to send (the agency's name
   is fine) and give that.
4. **Order of work.** Migrate like for like first, launch, then redesign as a separate project on
   the migrated Astro site. A redesign inside the migration breaks the identical-HTML guarantee.
   If the designer wants both at once, say so plainly and let them choose.
5. **Gates.** The skill runs five stages with its own review gates. Pass its checkpoints to the
   designer; do not answer them yourself. Use `--auto` only if the designer asks for it.
6. **Defaults that differ from ours.** It shapes content maps for Payload CMS; our default CMS is
   Sanity (or content collections with no editor). Raise it as a decision at its content stage.
   It also keeps the original CSS and markup, so Astro, TypeScript and plain-CSS-with-tokens
   defaults apply to the redesign phase, not the migration.

Pair it with Claude SEO: `drift baseline` on the live site before cutover, `drift compare` after,
and `technical` on the staging build. Redirects, canonical URLs and the sitemap are where
migrations lose rankings.

It writes into the project folder (`docs/`, `.crawl-cache/`, an Astro project). Keep `agency/`
for agency work and let the skill own its own folders. Its hard rules (record, never repair)
override the agency's polish habits for the whole migration.
