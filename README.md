# Animeverse News

**Live:** https://animeverse-news.vercel.app

A small web app that keeps you up to date with anime and manga news. It pulls headlines from public RSS feeds, merges them into one feed and checks for new stories every 5 minutes. It can also show a browser pop-up when something new lands.

**Stack:** React + Vite + Tailwind CSS for the page, and a single Vercel serverless function (`api/news.js`) that reads the RSS feeds. There is no database and no API keys, and everything runs on free tiers with no payment card.

## Run it locally

You need Node.js 20 or newer.

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:5180. (Port 5180 is used because 5173 is often taken by another Vite project.)

`npm run dev` also serves `/api/news` itself, through a tiny plugin in `vite.config.js`. That means you don't need the Vercel CLI or a Vercel login to work locally.

## How it works

```
browser (React)  ──every 5 min──►  /api/news  ──►  RSS feeds
   │                                  │            Anime News Network
   │  marks NEW stories,              │            Crunchyroll News
   │  optional browser pop-ups        │            MyAnimeList
   ▼                                  ▼            Otaku USA
 localStorage (what you've seen)   10-minute in-memory cache + CDN cache
```

- **Why a server function?** Browsers block pages from reading other sites' RSS feeds directly (CORS). The function reads them on the server and returns clean JSON.
- **Why RSS?** These are the official feeds the sites publish so readers can do exactly this. The app shows only the headline, a short snippet and a link back, so the full article is always read on the original site. No scraping is involved.
- **Caching:** the feeds are fetched at most every 10 minutes per server instance, and Vercel's CDN caches the response for 5 minutes. Busy traffic never hammers the sources.
- **"NEW" badges:** stories you haven't seen since your last visit are marked NEW. This is tracked in your browser's localStorage, so each visitor gets their own without needing accounts.
- **Notifications:** click "Turn on notifications" and allow them. You'll get a pop-up for new stories while the tab is open (even in the background).

To add or remove a news source, edit the `SOURCES` list in [`lib/news.js`](lib/news.js).

## Project layout

| Path | What it is |
|---|---|
| `api/news.js` | Vercel serverless function: `GET /api/news` |
| `lib/news.js` | Fetches, merges, de-duplicates and caches the RSS feeds |
| `src/App.jsx` | The feed page: filters, search, auto-refresh, notifications |
| `vite.config.js` | Vite + React + Tailwind, and the local `/api/news` route |

## Deploy to Vercel (free, no card)

1. Push this repo to GitHub.
2. On vercel.com, sign in with GitHub, click **Add New → Project** and import the repo.
3. Keep the defaults (Framework: Vite) and deploy. Vercel builds the page and turns `api/news.js` into a function automatically.

## Roadmap (next steps)

1. **Airing schedule:** "airing today / this week" from the Jikan API (`/v4/schedules`), plus a "follow" button on shows. Follows are stored in localStorage, so no accounts are needed yet.
2. **Episode alerts:** a pop-up when a followed show's episode airs.
3. **Manga chapters:** new chapters for followed series from the MangaDex public API.
4. **Notifications with the tab closed:** Web Push (free, using VAPID keys) and a Vercel cron job. This needs somewhere to store subscriptions, for example a free Neon Postgres database.
5. **Accounts** (only if follows need to sync across devices).
