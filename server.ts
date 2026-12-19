import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  getGameTrailersFeed,
  getMovieTrailersFeed,
  getProductTrailersFeed,
  searchYouTubeTrailers,
  type SearchScope,
} from './api/_feeds.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');

  app.get('/api/trailers', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await getMovieTrailersFeed(forceRefresh);
      res.setHeader('Cache-Control', forceRefresh ? 'no-store' : 'public, max-age=60');
      res.json(data);
    } catch (error) {
      console.error('Failed to fetch IGN Movie Trailers:', error);
      res.status(502).json({
        error: 'Unable to load trailers from IGN Movie Trailers right now. Please try again.',
      });
    }
  });

  app.get('/api/games', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await getGameTrailersFeed(forceRefresh);
      res.setHeader('Cache-Control', forceRefresh ? 'no-store' : 'public, max-age=60');
      res.json(data);
    } catch (error) {
      console.error('Failed to fetch IGN GameTrailers:', error);
      res.status(502).json({
        error: 'Unable to load game trailers from IGN GameTrailers right now. Please try again.',
      });
    }
  });

  app.get('/api/products', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1';
      const data = await getProductTrailersFeed(forceRefresh);
      res.setHeader('Cache-Control', forceRefresh ? 'no-store' : 'public, max-age=60');
      res.json(data);
    } catch (error) {
      console.error('Failed to fetch product trailers:', error);
      res.status(502).json({
        error: 'Unable to load product trailers right now. Please try again.',
      });
    }
  });

  app.get('/api/search', async (req, res) => {
    const rawQuery =
      typeof req.query.q === 'string'
        ? req.query.q.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim()
        : '';
    if (rawQuery.length < 2 || rawQuery.length > 80) {
      res.status(400).json({error: 'Please enter between 2 and 80 characters to search.'});
      return;
    }

    const rawScope = typeof req.query.scope === 'string' ? req.query.scope.toLowerCase() : 'film';
    const scope: SearchScope =
      rawScope === 'games' ? 'games' : rawScope === 'products' ? 'products' : 'film';

    try {
      const data = await searchYouTubeTrailers(rawQuery, scope);
      res.setHeader('Cache-Control', 'public, max-age=120');
      res.json(data);
    } catch (error) {
      console.error('YouTube trailer search failed:', error);
      res.status(502).json({
        error: 'Unable to search YouTube trailers right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TrailerPark running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
