// Fetches anime news from public RSS feeds and merges it into one list.
// Shared by the Vercel function (api/news.js) and the local Vite dev server.
import Parser from 'rss-parser';

export const SOURCES = [
  { id: 'ann', name: 'Anime News Network', url: 'https://www.animenewsnetwork.com/all/rss.xml?ann-edition=w' },
  { id: 'crunchyroll', name: 'Crunchyroll News', url: 'https://cr-news-api-service.prd.crunchyrollsvc.com/v1/en-US/rss' },
  { id: 'mal', name: 'MyAnimeList', url: 'https://myanimelist.net/rss/news.xml' },
  { id: 'otakuusa', name: 'Otaku USA', url: 'https://otakuusamagazine.com/feed/' },
];

const CACHE_MS = 10 * 60 * 1000; // re-fetch the feeds at most every 10 minutes
const MAX_ITEMS = 200;

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'animeverse-news/0.1 (personal RSS reader)' },
  customFields: { item: [['media:thumbnail', 'mediaThumbnail'], ['media:content', 'mediaContent']] },
});

let cache = { at: 0, data: null };

function pickImage(item) {
  const fromMedia = (m) => m?.$?.url || (Array.isArray(m) ? m[0]?.$?.url : undefined);
  if (fromMedia(item.mediaThumbnail)) return fromMedia(item.mediaThumbnail);
  if (fromMedia(item.mediaContent)) return fromMedia(item.mediaContent);
  if (item.enclosure?.url && /^image\//.test(item.enclosure.type || 'image/')) return item.enclosure.url;
  const img = /<img[^>]+src=["']([^"']+)["']/i.exec(item.content || item['content:encoded'] || '');
  return img ? img[1] : null;
}

function summarize(text = '') {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 240 ? clean.slice(0, 237).trimEnd() + '…' : clean;
}

async function fetchSource(source) {
  const feed = await parser.parseURL(source.url);
  return feed.items.map((item) => ({
    id: item.guid || item.link,
    title: (item.title || '').trim(),
    link: item.link,
    source: source.id,
    sourceName: source.name,
    date: item.isoDate || (item.pubDate ? new Date(item.pubDate).toISOString() : null),
    summary: summarize(item.contentSnippet || item.summary || ''),
    image: pickImage(item),
    categories: (item.categories || []).map((c) => (typeof c === 'string' ? c : c?._)).filter(Boolean).slice(0, 4),
  }));
}

export async function getNews() {
  if (cache.data && Date.now() - cache.at < CACHE_MS) return cache.data;

  const results = await Promise.allSettled(SOURCES.map(fetchSource));
  const seen = new Set();
  const items = results
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .filter((it) => it.link && it.title && !seen.has(it.link) && seen.add(it.link))
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
    .slice(0, MAX_ITEMS);

  const data = {
    fetchedAt: new Date().toISOString(),
    sources: SOURCES.map((s, i) => ({
      id: s.id,
      name: s.name,
      ok: results[i].status === 'fulfilled',
      error: results[i].status === 'rejected' ? String(results[i].reason?.message || results[i].reason) : undefined,
    })),
    items,
  };
  // Only cache when at least one feed worked, so a network blip is retried soon.
  if (items.length) cache = { at: Date.now(), data };
  return data;
}
