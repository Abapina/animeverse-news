import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { getNews } from './lib/news.js';

// In local dev, serve /api/news from the same code Vercel runs as a function,
// so `npm run dev` is all you need (no Vercel CLI or login).
const localApi = {
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use('/api/news', async (_req, res) => {
      try {
        const data = await getNews();
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      } catch (err) {
        res.statusCode = 502;
        res.end(JSON.stringify({ error: String(err?.message || err) }));
      }
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi],
  server: { port: 5180 },
});
