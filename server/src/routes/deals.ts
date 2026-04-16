import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { dealCreateSchema, dealUpdateSchema, dealStageChangeSchema, dealListQuerySchema } from '@odm-crm/shared';
import * as service from '../services/deal.service.js';
import * as activityService from '../services/activity.service.js';

export const dealsRouter = new Hono();

dealsRouter.get('/pipeline', async (c) => {
  const result = await service.getPipelineSummary();
  return c.json(result);
});

dealsRouter.get('/', zValidator('query', dealListQuerySchema), async (c) => {
  const query = c.req.valid('query');
  const result = await service.listDeals(query);
  return c.json(result);
});

dealsRouter.get('/:id', async (c) => {
  const deal = await service.getDeal(c.req.param('id'));
  if (!deal) return c.json({ error: 'Deal not found' }, 404);
  return c.json(deal);
});

dealsRouter.post('/', zValidator('json', dealCreateSchema), async (c) => {
  const data = c.req.valid('json');
  const deal = await service.createDeal(data);
  await activityService.logActivity({
    type: 'deal_created',
    description: `Deal "${deal!.title}" created`,
    entityType: 'deal',
    entityId: deal!.id,
  });
  return c.json(deal, 201);
});

dealsRouter.patch('/:id/stage', zValidator('json', dealStageChangeSchema), async (c) => {
  const { stage } = c.req.valid('json');
  const deal = await service.updateDeal(c.req.param('id'), { stage });
  if (!deal) return c.json({ error: 'Deal not found' }, 404);
  await activityService.logActivity({
    type: 'deal_stage_changed',
    description: `Deal "${deal.title}" moved to ${stage}`,
    entityType: 'deal',
    entityId: deal.id,
    metadata: JSON.stringify({ newStage: stage }),
  });
  return c.json(deal);
});

dealsRouter.patch('/:id', zValidator('json', dealUpdateSchema), async (c) => {
  const data = c.req.valid('json');
  const deal = await service.updateDeal(c.req.param('id'), data);
  if (!deal) return c.json({ error: 'Deal not found' }, 404);
  await activityService.logActivity({
    type: 'deal_updated',
    description: `Deal "${deal.title}" updated`,
    entityType: 'deal',
    entityId: deal.id,
  });
  return c.json(deal);
});

dealsRouter.delete('/:id', async (c) => {
  await service.deleteDeal(c.req.param('id'));
  return c.json({ success: true });
});

dealsRouter.post('/:id/tags', async (c) => {
  const { tagIds } = await c.req.json<{ tagIds: string[] }>();
  await service.addTagsToDeal(c.req.param('id'), tagIds);
  return c.json({ success: true });
});

dealsRouter.delete('/:id/tags/:tagId', async (c) => {
  await service.removeTagFromDeal(c.req.param('id'), c.req.param('tagId'));
  return c.json({ success: true });
});
