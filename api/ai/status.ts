import type { IncomingMessage, ServerResponse } from 'node:http';
// @ts-ignore - emitted by the build step from server.ts
import { createApiApp } from '../../server.js';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  app(req as never, res as never);
}
