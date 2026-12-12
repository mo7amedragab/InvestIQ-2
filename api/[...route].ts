import type { IncomingMessage, ServerResponse } from 'node:http';
// @ts-ignore - emitted by the build step from server.ts
import { createApiApp } from '../server.js';

/**
 * Serverless entry for Vercel.
 *
 * Every /api/* request lands in this one function, which runs the exact Express
 * app the local server uses. The Gemini key is read from process.env on the
 * server only, so it never reaches the browser: visitors can call /api/ai/chat
 * but they can never see the key.
 *
 * The app is created once per instance and reused across warm invocations.
 */
const app = createApiApp();

type VercelRequest = IncomingMessage & { query?: { route?: string | string[] } };

/**
 * Vercel normally hands us the original URL (/api/ai/chat?lang=ar). If it hands
 * us the function's own path instead, rebuild it from the catch-all segments so
 * the Express routes still match.
 */
function toApiPath(req: VercelRequest): string {
  const url = req.url ?? '/';
  if (url.startsWith('/api/')) {
    return url;
  }
  const search = url.includes('?') ? url.slice(url.indexOf('?')) : '';
  const raw = req.query?.route;
  const segments = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return `/api${segments.length ? `/${segments.join('/')}` : ''}${search}`;
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  const vercelReq = req as VercelRequest;
  vercelReq.url = toApiPath(vercelReq);
  app(req as never, res as never);
}
