import { Hono } from 'hono';
import * as service from '../services/search.service.js';

export const searchRouter = new Hono();

searchRouter.get('/', async (c) => {
  const q = c.req.query('q') || '';
  const results = await service.globalSearch(q);
  return c.json(results);
});
