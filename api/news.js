// Vercel serverless function: GET /api/news
// RSS feeds can't be read straight from the browser (CORS), so this fetches them server-side.
import { getNews } from '../lib/news.js';

export default async function handler(req, res) {
  try {
    const data = await getNews();
    // Let Vercel's CDN cache the response for 5 minutes, so the feeds aren't hit on every visit.
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.status(200).json(data);
  } catch (err) {
    res.status(502).json({ error: 'Could not load news feeds', detail: String(err?.message || err) });
  }
}
