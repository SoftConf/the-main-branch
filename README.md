# the-main-branch

Website of the Main Branch Podcast, the Devoxx Greece and Voxxed Days Thessaloniki podcast.
Built with [Astro](https://astro.build) and deployed to GitHub Pages, the same way as devoxx.gr.

## Run it locally

```sh
npm install
npm run dev            # http://localhost:4321
```

## Where things live

| What | Where |
| --- | --- |
| Episodes shown in the log | `src/data/episodes.json` |
| Menu, hero text, channel links, topics, conferences, "suggest a topic" text | `src/data/site.json` |
| Homepage layout | `src/pages/index.astro` |
| Header, footer, `<head>` | `src/layouts/Base.astro` |
| Colours, fonts, layout | `src/styles/global.css` |
| Logo and favicons | `public/images/` |

Common edits:

- **New episode:** copy the entry at the top of `src/data/episodes.json`, paste it above, and change every field. Delete `guests`, `note` or `branch` if they don't apply to the new episode, or the old values still show.
  - `number`: one more than the last episode. The highest `number` becomes `HEAD`, and each episode page links to the previous and next number, so don't skip numbers.
  - `title` and `slug`. The slug is the episode number and the title in lower case with dashes, like `004-my-episode-title`. The episode page is at `/episodes/<slug>/`, so don't change the slug once the episode is out.
  - `guests` or `note`: the line under the title. If both are set, `guests` is shown. The `branch` label only appears next to `guests`.
  - `branch` (optional): an episode with a `branch` label is drawn as an orange branch that merges back into main; without one it sits on the main line. The `HEAD` episode is always drawn on main.
  - `topic`: see below.
  - `date` and `duration`: what the episode list shows, like `7 Oct 2026` and `45 min`.
  - `published` and `seconds`: the same date as `2026-10-07` and the exact length in seconds. The episode page and search engines use these, so keep them in step with `date` and `duration`.
  - `youtube`: the full `https://www.youtube.com/watch?v=...` link. The episode page takes the video from it, so a `youtu.be` short link won't work.
  - `spotify`: the Spotify episode link.
  - `image` (optional): the episode's cover, saved in `public/images/episodes/` and written as `/images/episodes/004.jpg`. Use a 16:9 JPEG or PNG; other shapes are cropped to 16:9 on the page. It replaces the YouTube thumbnail on the episode page and in link previews. Without it the page uses the YouTube thumbnail.
  - `language`: `el` for Greek, `en` for English. The episode page shows the name from `languages` in `src/data/site.json`; add a language there before using it.
  - `description`: a few sentences for the episode page and search results.
  - `people`: everyone on the mic, each with a `name` and, if you want one shown under the name, a `role`. The build fails without it.

  Before you push, run `npm run check` and `npm run build`, then open the new episode in `npm run dev` and check the list entry and its page. `npm run check` catches missing or mismatched fields, and every pull request runs both, but still look at the page: some mistakes only show there or in its metadata, as "undefined", "NaN" or "Invalid Date".
- **Topic filter:** `topic` must be one of the `topics` in `src/data/site.json`, spelled exactly the same, or no filter button selects the episode.
- **Suggest a topic:** the form opens a prefilled issue on the repository set in `repo` in `src/data/site.json`.
- **Channels:** the links and their order are in `channels` in `src/data/site.json`. The one marked `primary` is the highlighted button. Icon shapes are in `src/data/icons.json`.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages.
In the repository settings, set **Pages → Source** to **GitHub Actions**.

The site is served from `https://mainbranch.fm`. The custom domain is set under **Settings → Pages**; until its DNS is live the site is at `https://softconf.github.io/the-main-branch/`.
