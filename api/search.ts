import type {IncomingMessage, ServerResponse} from 'node:http';
import {searchYouTubeTrailers, type SearchScope} from './_feeds.js';

interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown, cacheControl: string) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.end(JSON.stringify(body));
}

function getParam(req: ApiRequest, key: string): string {
  const fromQuery = req.query?.[key];
  if (typeof fromQuery === 'string') return fromQuery;
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === 'string') return fromQuery[0];
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      return parsed.searchParams.get(key) || '';
    } catch {
      return '';
    }
  }
  return '';
}

function normalizeScope(raw: string): SearchScope {
  if (raw === 'games') return 'games';
  if (raw === 'products') return 'products';
  return 'film';
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(res, 405, {error: 'Method not allowed'}, 'no-store');
    return;
  }

  const rawQuery = getParam(req, 'q').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  if (rawQuery.length < 2 || rawQuery.length > 80) {
    sendJson(res, 400, {error: 'Please enter between 2 and 80 characters to search.'}, 'no-store');
    return;
  }

  const scope = normalizeScope(getParam(req, 'scope').toLowerCase());

  try {
    const data = await searchYouTubeTrailers(rawQuery, scope);
    sendJson(res, 200, data, 'public, s-maxage=300, stale-while-revalidate=600');
  } catch (error) {
    console.error('YouTube trailer search failed:', error);
    sendJson(
      res,
      502,
      {error: 'Unable to search YouTube trailers right now. Please try again.'},
      'no-store',
    );
  }
}
