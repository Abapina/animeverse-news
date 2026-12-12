import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { getNews } from './lib/news.js';
import { getSchedule } from './lib/anilist.js';

// In local dev, serve the /api routes from the same code Vercel runs as functions,
// so `npm run dev` is all you need (no Vercel CLI or login).
const routes = { '/api/news': getNews, '/api/schedule': getSchedule };

const localApi = {
  name: 'local-api',
  configureServer(server) {
    for (const [path, load] of Object.entries(routes)) {
      server.middlewares.use(path, async (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        try {
          res.end(JSON.stringify(await load()));
        } catch (err) {
          res.statusCode = 502;
          res.end(JSON.stringify({ error: String(err?.message || err) }));
        }
      });
    }
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi],
  server: { port: 5180 },
});
