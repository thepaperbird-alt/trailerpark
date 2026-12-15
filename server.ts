import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  getGameTrailersFeed,
  getMovieTrailersFeed,
  getProductTrailersFeed,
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
