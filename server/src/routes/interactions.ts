import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { interactionCreateSchema, interactionUpdateSchema, interactionListQuerySchema } from '@odm-crm/shared';
import * as service from '../services/interaction.service.js';
import * as activityService from '../services/activity.service.js';

export const interactionsRouter = new Hono();

interactionsRouter.get('/', zValidator('query', interactionListQuerySchema), async (c) => {
  const query = c.req.valid('query');
  const result = await service.listInteractions(query);
  return c.json(result);
});

interactionsRouter.get('/:id', async (c) => {
  const interaction = await service.getInteraction(c.req.param('id'));
  if (!interaction) return c.json({ error: 'Interaction not found' }, 404);
  return c.json(interaction);
});

interactionsRouter.post('/', zValidator('json', interactionCreateSchema), async (c) => {
  const data = c.req.valid('json');
  const interaction = await service.createInteraction(data);
  await activityService.logActivity({
    type: 'interaction_added',
    description: `${data.type}: ${data.subject}`,
    entityType: 'interaction',
    entityId: interaction!.id,
  });
  return c.json(interaction, 201);
});

interactionsRouter.patch('/:id', zValidator('json', interactionUpdateSchema), async (c) => {
  const data = c.req.valid('json');
  const interaction = await service.updateInteraction(c.req.param('id'), data);
  if (!interaction) return c.json({ error: 'Interaction not found' }, 404);
  return c.json(interaction);
});

interactionsRouter.delete('/:id', async (c) => {
  await service.deleteInteraction(c.req.param('id'));
  return c.json({ success: true });
});
