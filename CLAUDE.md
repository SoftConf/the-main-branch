# the-main-branch

Website of the Main Branch Podcast, the Devoxx Greece and Voxxed Days Thessaloniki podcast, organised by
SoftConf. A fully static [Astro](https://astro.build) site: no CMS, no backend, no client framework.
Content lives in two JSON files; pages are `.astro` templates. Pushing to `main` deploys to production
(`https://mainbranch.fm`, GitHub Pages). The repo is `SoftConf/the-main-branch`.

`README.md` has the "where things live" table for content editors. This file covers what you need to
change the site safely.

## Commands

```sh
npm ci             # after every pull: a stale node_modules makes the build fail on missing modules
npm run dev        # http://localhost:4321
npm run build      # into dist/; the only automated check there is
npm run preview    # serve dist/
```

There are no tests, no linter and no PR build workflow. A change is verified by `npm run build` passing
and by looking at the affected pages in `npm run dev` (the `dev` preview server in
`.claude/launch.json`), at desktop and phone width (about 375 px).

There is no `.nvmrc`. The deploy workflow uses Node 22, and Astro 7 needs Node 22.23.4 or newer
(`engines` in its `package.json`).

## Workflow

- Never push to `main`: it deploys straight to production. Work on a branch and open a PR. PRs so far
  have landed as merge commits.
- `main` has **no branch protection**. The deny rules in `.claude/settings.json` block the usual
  spellings of a push to `main` and of a force push, but not a bare `git push` while on `main`. Check the
  current branch before any push.
- The only workflow is `.github/workflows/deploy.yml`, which runs on pushes to `main` (and by hand). It
  builds with `SITE` and `BASE` taken from the GitHub Pages settings.
- Commit and PR titles are short imperative sentences ("Add a page for every episode").
- `.claude/settings.json` (shared permissions) and `.claude/launch.json` are committed; personal
  overrides go in `.claude/settings.local.json`, which is gitignored, as are local drafts such as
  `pr-description-*.md`.

## Layout of the code

See the table in `README.md`. In addition:

| Path | Holds |
| --- | --- |
| `src/pages/episodes/[slug].astro` | One page per episode, with schema.org `PodcastEpisode` and `VideoObject` JSON-LD and a click-to-load YouTube player |
| `src/pages/404.astro` | Not-found page (`noindex`) |
| `src/pages/robots.txt.js` | robots.txt pointing to the sitemap |
| `src/components/Icon.astro` | Renders a shape from `src/data/icons.json` |
| `src/lib.js` | `url()` base-path helper and `isExternal()` |
| `astro.config.mjs` | `site`, `base`, `trailingSlash: 'always'`, the `/episodes/` redirect, sitemap |

## Episodes: rules that are easy to break

An entry in `src/data/episodes.json` needs more fields than the README lists. Copy an existing entry.

- **`youtube` must be a `https://www.youtube.com/watch?v=...` URL.** The episode page reads the `v`
  parameter for the thumbnail and the embedded player; a `youtu.be` short link gives no video id.
- **Date and length are stored twice.** The homepage shows the display strings `date` ("7 Oct 2026")
  and `duration` ("45 min"). The episode page and its JSON-LD use `published` (ISO date) and `seconds`.
  Change both pairs together.
- **`people`** (`name`, `role`) and **`description`** are required: the episode page and its JSON-LD
  use them, and a missing `people` fails the build.
- **`slug`** is `NNN-kebab-case-title` (`003-from-junior-to-staff-principal-engineer-in-skg`); it is the
  URL `/episodes/<slug>/`. Changing a published slug breaks links to it.
- **`number`** orders everything. The highest is drawn as `HEAD`, and the episode pages link to
  `number - 1` and `number + 1`, so numbers should have no gaps.
- **`topic`** must be one of `topics` in `src/data/site.json`, or no filter button selects the episode (it still shows under All).
- **`guests` or `note`** is the line under the title; `guests` wins when both are set. **`branch`** is
  optional and draws the orange branch that merges back into main; it is ignored on the `HEAD` episode.
- **"In Greek" is hard-coded** in the episode page text and its meta description, while `language` feeds
  only the JSON-LD. An episode in another language needs that template changed. `<html lang="en">` in
  `Base.astro` is hard-coded too (the site's own text is English).

## Site-wide rules

**Base path.** The build supports a non-root base (`BASE` env var, `/the-main-branch` on the github.io
URL) even though production is at `/`. In `.astro` files, wrap every internal link and image path with
`url()` from `src/lib.js`; `https:`, `mailto:`, `tel:` and `#` links pass through unchanged. In JSON
data, write root-relative paths (`/images/logo-mark.jpg`, `/#episodes`).

**Trailing slashes.** `trailingSlash: 'always'`: internal links end in `/` (`/episodes/<slug>/`).

**`/episodes/` redirects to `/#episodes`.** If you build a real episodes index page, remove that
redirect in `astro.config.mjs` or the two will collide.

**SEO.** Every page gives `Base` a `title` and its own `description`. Canonical, Open Graph and JSON-LD
URLs are always `https` (`astro.config.mjs` forces it). The homepage emits `PodcastSeries` JSON-LD from
`site.json`. New pages are picked up by the sitemap automatically; `noindex` on `Base` swaps the
canonical link for a robots `noindex` tag. Keep exactly one `<h1>` per page and give content images
meaningful `alt` text (`alt=""` for decorative ones).

**The git theme.** The site is styled as a git repository: the episode list is `git log --episodes`,
the conferences are remotes (`origin/athens`), the suggest form says "Open a pull request" but opens a
prefilled GitHub issue on `site.repo`. Keep new copy in that voice.

## Writing style for site text

Short, plain sentences describing what the listener gets. The site name is "Main Branch Podcast" and
the organiser is SoftConf.
