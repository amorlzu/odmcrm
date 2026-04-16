import type { Context } from 'hono';

export function errorHandler(err: Error, c: Context) {
  console.error(`[Error] ${err.message}`, err.stack);
  return c.json({ error: err.message || 'Internal Server Error' }, 500);
}
