import { Hono } from 'hono';
import * as service from '../services/activity.service.js';

export const activitiesRouter = new Hono();

activitiesRouter.get('/', async (c) => {
  const query = {
    page: Number(c.req.query('page')) || 1,
    limit: Number(c.req.query('limit')) || 20,
    entityType: c.req.query('entityType'),
    entityId: c.req.query('entityId'),
  };
  const result = await service.listActivities(query);
  return c.json(result);
});
