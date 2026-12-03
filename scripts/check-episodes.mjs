// Checks src/data/episodes.json for the mistakes the build does not catch: most of them
// only show on the page as "undefined", "NaN" or "Invalid Date". The rules are the ones in
// README.md ("New episode") and CLAUDE.md. Run with `npm run check`.
//
// Usage: node scripts/check-episodes.mjs [episodes.json] [site.json]
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const episodesPath = process.argv[2] ? resolve(process.argv[2]) : join(root, 'src/data/episodes.json');
const sitePath = process.argv[3] ? resolve(process.argv[3]) : join(root, 'src/data/site.json');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REQUIRED_TEXT = ['title', 'slug', 'topic', 'date', 'duration', 'youtube', 'published', 'language', 'description'];
const ALLOWED = new Set([...REQUIRED_TEXT, 'spotify', 'number', 'seconds', 'people', 'guests', 'note', 'branch', 'image']);

const errors = [];

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    console.error(`${path}: ${err.message}`);
    process.exit(1);
  }
}

const episodes = readJson(episodesPath);
const site = readJson(sitePath);
const topics = site.topics ?? [];
const languages = site.languages ?? {};

if (!Array.isArray(episodes) || episodes.length === 0) {
  console.error(`${episodesPath}: expected a non-empty list of episodes`);
  process.exit(1);
}

const isText = (v) => typeof v === 'string' && v.trim() !== '';

function checkEpisode(ep, index) {
  if (ep === null || typeof ep !== 'object' || Array.isArray(ep)) {
    errors.push(`entry at position ${index + 1} is not an episode object`);
    return;
  }
  const name = isText(ep.slug) ? ep.slug : `episode at position ${index + 1}`;
  const fail = (msg) => errors.push(`${name}: ${msg}`);

  for (const key of Object.keys(ep)) {
    if (!ALLOWED.has(key)) fail(`unknown field "${key}" (a typo? the templates ignore it)`);
  }
  for (const key of REQUIRED_TEXT) {
    if (!isText(ep[key])) fail(`"${key}" is missing or empty`);
  }

  if (!Number.isInteger(ep.number) || ep.number < 1) fail('"number" must be a whole number from 1 up');
  if (!Number.isInteger(ep.seconds) || ep.seconds < 1) fail('"seconds" must be a whole number of seconds');

  if (!isText(ep.guests) && !isText(ep.note)) fail('set "guests" or "note": it is the line under the title');
  for (const key of ['guests', 'note', 'branch']) {
    if (key in ep && !isText(ep[key])) fail(`"${key}" is empty: delete it if it does not apply`);
  }

  if (!Array.isArray(ep.people) || ep.people.length === 0) {
    fail('"people" must list everyone on the mic');
  } else {
    ep.people.forEach((p, i) => {
      if (!isText(p?.name)) fail(`people[${i}] needs a "name"`);
      // `role` is optional: the page leaves the line under the name out when it is missing.
      if (p && 'role' in p && !isText(p.role)) fail(`people[${i}] has an empty "role": delete it if there is none`);
    });
  }

  if (isText(ep.slug)) {
    if (!/^\d{3}-[a-z0-9]+(-[a-z0-9]+)*$/.test(ep.slug)) {
      fail('"slug" must be the 3-digit number and the title in lower case with dashes, like 004-my-episode-title');
    } else if (Number.isInteger(ep.number) && ep.slug.slice(0, 3) !== String(ep.number).padStart(3, '0')) {
      fail(`"slug" starts with ${ep.slug.slice(0, 3)} but "number" is ${ep.number}`);
    }
  }

  if (isText(ep.topic) && !topics.includes(ep.topic)) {
    fail(`"topic" "${ep.topic}" is not one of the topics in site.json (${topics.join(', ')})`);
  }

  if (isText(ep.youtube)) {
    let u;
    try {
      u = new URL(ep.youtube);
    } catch {}
    if (!u || u.protocol !== 'https:' || u.hostname !== 'www.youtube.com' || u.pathname !== '/watch' || !u.searchParams.get('v')) {
      fail('"youtube" must be a full https://www.youtube.com/watch?v=... link (a youtu.be short link gives no video)');
    }
  }

  // `spotify` is optional: the Listen links only show when it is set.
  if ('spotify' in ep && !(isText(ep.spotify) && ep.spotify.startsWith('https://open.spotify.com/episode/'))) {
    fail('"spotify" must be an https://open.spotify.com/episode/... link');
  }

  // `published` (ISO) and `date` (display) are the same day written twice.
  let published;
  if (isText(ep.published)) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ep.published);
    const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (!d || d.toISOString().slice(0, 10) !== ep.published) {
      fail(`"published" "${ep.published}" is not a real date written as YYYY-MM-DD`);
    } else {
      published = d;
    }
  }
  if (isText(ep.date)) {
    const m = /^(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})$/.exec(ep.date);
    if (!m || !MONTHS.includes(m[2])) {
      fail(`"date" "${ep.date}" must look like 7 Oct 2026`);
    } else if (published) {
      const expected = `${published.getUTCDate()} ${MONTHS[published.getUTCMonth()]} ${published.getUTCFullYear()}`;
      if (ep.date !== expected) fail(`"date" is ${ep.date} but "published" is ${ep.published} (${expected})`);
    }
  }

  // `duration` is shown on the homepage, Math.floor(seconds / 60) on the episode page.
  if (isText(ep.duration)) {
    const m = /^(\d+) min$/.exec(ep.duration);
    if (!m) {
      fail(`"duration" "${ep.duration}" must look like 45 min`);
    } else if (Number.isInteger(ep.seconds) && +m[1] !== Math.floor(ep.seconds / 60)) {
      fail(`"duration" is ${ep.duration} but "seconds" is ${ep.seconds} (${(ep.seconds / 60).toFixed(1)} min)`);
    }
  }

  // The episode page and its meta description name the language from `languages` in site.json.
  if (isText(ep.language) && !isText(languages[ep.language])) {
    fail(`"language" "${ep.language}" is not one of the languages in site.json (${Object.keys(languages).join(', ')})`);
  }

  if ('image' in ep) {
    if (!isText(ep.image) || !ep.image.startsWith('/images/')) {
      fail('"image" must be a root-relative path like /images/episodes/004.jpg');
    } else if (!existsSync(join(root, 'public', ep.image))) {
      fail(`"image" ${ep.image} is not in public/`);
    }
  }
}

episodes.forEach(checkEpisode);

// Numbers order everything and the episode pages link to number - 1 and number + 1.
const numbers = episodes.map((e) => e?.number).filter(Number.isInteger);
const seen = new Set();
for (const n of numbers) {
  if (seen.has(n)) errors.push(`episode number ${n} is used more than once`);
  seen.add(n);
}
for (let n = 1; n <= Math.max(...numbers); n++) {
  if (!seen.has(n)) errors.push(`no episode has number ${n}: numbers must have no gaps`);
}

const slugs = new Set();
for (const s of episodes.map((e) => e?.slug).filter(isText)) {
  if (slugs.has(s)) errors.push(`slug ${s} is used more than once`);
  slugs.add(s);
}

if (errors.length > 0) {
  console.error(`${episodesPath}: ${errors.length} problem(s)\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`${episodesPath}: ${episodes.length} episodes OK`);
