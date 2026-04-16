import { Hono } from 'hono';
import * as service from '../services/dashboard.service.js';

export const dashboardRouter = new Hono();

dashboardRouter.get('/metrics', async (c) => {
  const metrics = await service.getDashboardMetrics();
  return c.json(metrics);
});

dashboardRouter.get('/pipeline', async (c) => {
  const pipeline = await service.getPipelineByStage();
  return c.json(pipeline);
});

dashboardRouter.get('/recent-activities', async (c) => {
  const limit = Number(c.req.query('limit')) || 10;
  const activities = await service.getRecentActivities(limit);
  return c.json(activities);
});
