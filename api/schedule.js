// Vercel serverless function: GET /api/schedule
// Currently-airing anime and their next episode times (AniList), cached on the CDN.
import { getSchedule } from '../lib/anilist.js';

export default async function handler(req, res) {
  try {
    const data = await getSchedule();
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    res.status(200).json(data);
  } catch (err) {
    res.status(502).json({ error: 'Could not load the airing schedule', detail: String(err?.message || err) });
  }
}
