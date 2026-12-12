// Currently-airing anime with their next episode, from the free AniList GraphQL API.
// Shared by the Vercel function (api/schedule.js) and the local Vite dev server.
// AniList asks clients to stay under its rate limit (about 30-90 requests a minute),
// so results are cached and only a handful of pages are fetched per refresh.

const ENDPOINT = 'https://graphql.anilist.co';
const CACHE_MS = 30 * 60 * 1000; // airing times rarely change; refresh every 30 minutes
const MAX_PAGES = 6; // 6 x 50 = the 300 most popular airing shows

const QUERY = `
query ($page: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo { hasNextPage }
    media(type: ANIME, status: RELEASING, isAdult: false, sort: POPULARITY_DESC) {
      id
      idMal
      title { romaji english }
      siteUrl
      coverImage { medium color }
      format
      episodes
      genres
      nextAiringEpisode { episode airingAt }
    }
  }
}`;

let cache = { at: 0, data: null };

async function fetchPage(page) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { page } }),
  });
  if (!res.ok) throw new Error(`AniList answered ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(json.errors.map((e) => e.message).join('; '));
  return json.data.Page;
}

export async function getSchedule() {
  if (cache.data && Date.now() - cache.at < CACHE_MS) return cache.data;

  const shows = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { media, pageInfo } = await fetchPage(page);
    for (const m of media) {
      shows.push({
        id: m.id,
        idMal: m.idMal,
        title: m.title.english || m.title.romaji,
        romaji: m.title.romaji,
        url: m.siteUrl,
        malUrl: m.idMal ? `https://myanimelist.net/anime/${m.idMal}` : null,
        cover: m.coverImage?.medium || null,
        color: m.coverImage?.color || null,
        format: m.format,
        episodes: m.episodes,
        genres: (m.genres || []).slice(0, 3),
        // airingAt is a Unix time in seconds; keep it as-is and convert in the browser
        next: m.nextAiringEpisode ? { episode: m.nextAiringEpisode.episode, airingAt: m.nextAiringEpisode.airingAt } : null,
      });
    }
    if (!pageInfo.hasNextPage) break;
  }

  const data = { fetchedAt: new Date().toISOString(), shows };
  cache = { at: Date.now(), data };
  return data;
}
