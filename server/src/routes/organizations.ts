import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { organizationCreateSchema, organizationUpdateSchema, organizationListQuerySchema } from '@odm-crm/shared';
import * as service from '../services/organization.service.js';
import * as activityService from '../services/activity.service.js';

export const organizationsRouter = new Hono();

organizationsRouter.get('/', zValidator('query', organizationListQuerySchema), async (c) => {
  const query = c.req.valid('query');
  const result = await service.listOrganizations(query);
  return c.json(result);
});

organizationsRouter.get('/:id', async (c) => {
  const org = await service.getOrganization(c.req.param('id'));
  if (!org) return c.json({ error: 'Organization not found' }, 404);
  return c.json(org);
});

organizationsRouter.post('/', zValidator('json', organizationCreateSchema), async (c) => {
  const data = c.req.valid('json');
  const org = await service.createOrganization(data);
  await activityService.logActivity({
    type: 'organization_created',
    description: `Organization ${org!.name} created`,
    entityType: 'organization',
    entityId: org!.id,
  });
  return c.json(org, 201);
});

organizationsRouter.patch('/:id', zValidator('json', organizationUpdateSchema), async (c) => {
  const data = c.req.valid('json');
  const org = await service.updateOrganization(c.req.param('id'), data);
  if (!org) return c.json({ error: 'Organization not found' }, 404);
  await activityService.logActivity({
    type: 'organization_updated',
    description: `Organization ${org.name} updated`,
    entityType: 'organization',
    entityId: org.id,
  });
  return c.json(org);
});

organizationsRouter.delete('/:id', async (c) => {
  await service.deleteOrganization(c.req.param('id'));
  return c.json({ success: true });
});
