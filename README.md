# Animeverse News

**Live:** https://animeverse-news.vercel.app

A small web app that keeps you up to date with the animeverse. It has three tabs:

- **News:** headlines from public RSS feeds, merged into one feed and checked every 5 minutes.
- **This week:** every episode airing in the next 7 days, in your local time, with countdowns.
- **Following:** shows you've starred. You get a browser pop-up when a new episode of one of them airs.

**Stack:** React + Vite + Tailwind CSS for the page, and two Vercel serverless functions: `api/news.js` reads the RSS feeds and `api/schedule.js` gets airing times from AniList. There is no database and no API keys, and everything runs on free tiers with no payment card.

## Run it locally

You need Node.js 20 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:5180. (Port 5180 is used because 5173 is often taken by another Vite project.)

`npm run dev` also serves `/api/news` and `/api/schedule` itself, through a tiny plugin in `vite.config.js`. That means you don't need the Vercel CLI or a Vercel login to work locally.

## How it works

```
browser (React)  ──every 5 min──►  /api/news  ──►  RSS feeds
   │                                  │            Anime News Network
   │  marks NEW stories,              │            Crunchyroll News
   │  optional browser pop-ups        │            MyAnimeList
   ▼                                  ▼            Otaku USA
 localStorage (what you've seen)   10-minute in-memory cache + CDN cache

browser  ──every 30 min──►  /api/schedule  ──►  AniList GraphQL API
   │                         (30-minute cache)   all currently airing shows
   │  ★ follows + "episode out" checks every 30 s
   ▼
 localStorage (your follows)
```

- **Why a server function?** Browsers block pages from reading other sites' RSS feeds directly (CORS). The function reads them on the server and returns clean JSON.
- **Why RSS?** These are the official feeds the sites publish so readers can do exactly this. The app shows only the headline, a short snippet and a link back, so the full article is always read on the original site. No scraping is involved.
- **Caching:** the feeds are fetched at most every 10 minutes per server instance, and Vercel's CDN caches the response for 5 minutes. Busy traffic never hammers the sources.
- **"NEW" badges:** stories you haven't seen since your last visit are marked NEW. This is tracked in your browser's localStorage, so each visitor gets their own without needing accounts.
- **Why AniList for the schedule (and not Jikan)?** AniList gives each show's exact next episode number and air time, which countdowns and "episode is out" alerts need. Jikan only gives a weekly broadcast slot in Japan time (and it was unreachable from our network during development). AniList is free with no key; the app stays well inside its rate limit by caching for 30 minutes. Each show still carries its MyAnimeList id, so Jikan/MAL can be added later for show details.
- **Follows:** saved in your browser's localStorage, so no account is needed. Each follow remembers the next episode and the last one it announced. That way you get one pop-up per episode, even if the tab was closed when it aired; you see it when you next open the site, as long as that's within 2 days.
- **Notifications:** click "Turn on notifications" and allow them. You'll get a pop-up for new stories and for new episodes of followed shows while the site is open in a tab (even in the background).

To add or remove a news source, edit the `SOURCES` list in [`lib/news.js`](lib/news.js).

## Project layout

| Path | What it is |
|---|---|
| `api/news.js` | Vercel serverless function: `GET /api/news` |
| `api/schedule.js` | Vercel serverless function: `GET /api/schedule` |
| `lib/news.js` | Fetches, merges, de-duplicates and caches the RSS feeds |
| `lib/anilist.js` | Fetches all currently airing anime and their next episode from AniList |
| `src/App.jsx` | Page shell: tabs, notifications button, schedule loading |
| `src/components/` | `NewsFeed`, `Schedule`, `Following`, `ShowRow`, `NotifyButton` |
| `src/lib/useFollows.js` | Follows in localStorage, plus the "episode is out" check |
| `vite.config.js` | Vite + React + Tailwind, and the local `/api` routes |

## Deploy to Vercel (free, no card)

1. Push this repo to GitHub.
2. On vercel.com, sign in with GitHub, click **Add New → Project** and import the repo.
3. Keep the defaults (Framework: Vite) and deploy. Vercel builds the page and turns `api/news.js` into a function automatically.

## Roadmap (next steps)

1. ~~Airing schedule and follows~~ (done)
2. ~~Episode alerts~~ (done, while the site is open in a tab)
3. **Manga chapters:** new chapters for followed series from the MangaDex public API.
4. **Notifications with the tab closed:** Web Push (free, using VAPID keys) and a Vercel cron job. This needs somewhere to store subscriptions, for example a free Neon Postgres database.
5. **Accounts** (only if follows need to sync across devices).
