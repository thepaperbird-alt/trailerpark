import type {IncomingMessage, ServerResponse} from 'node:http';
import {getMovieTrailersFeed} from '../lib/feeds';

interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown, cacheControl: string) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.end(JSON.stringify(body));
}

function isForceRefresh(req: ApiRequest): boolean {
  if (req.query?.refresh === '1') return true;
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      return parsed.searchParams.get('refresh') === '1';
    } catch {
      return false;
    }
  }
  return false;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendJson(res, 405, {error: 'Method not allowed'}, 'no-store');
    return;
  }

  try {
    const forceRefresh = isForceRefresh(req);
    const data = await getMovieTrailersFeed(forceRefresh);
    const cacheHeader = forceRefresh
      ? 'no-store'
      : 'public, s-maxage=900, stale-while-revalidate=3600';
    sendJson(res, 200, data, cacheHeader);
  } catch (error) {
    console.error('Failed to fetch IGN Movie Trailers:', error);
    sendJson(
      res,
      502,
      {error: 'Unable to load trailers from IGN Movie Trailers right now. Please try again.'},
      'no-store',
    );
  }
}
