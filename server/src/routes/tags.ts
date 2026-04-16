import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { tagCreateSchema, tagUpdateSchema } from '@odm-crm/shared';
import * as service from '../services/tag.service.js';

export const tagsRouter = new Hono();

tagsRouter.get('/', async (c) => {
  const tags = await service.listTags();
  return c.json(tags);
});

tagsRouter.post('/', zValidator('json', tagCreateSchema), async (c) => {
  const data = c.req.valid('json');
  const tag = await service.createTag(data);
  return c.json(tag, 201);
});

tagsRouter.patch('/:id', zValidator('json', tagUpdateSchema), async (c) => {
  const data = c.req.valid('json');
  const tag = await service.updateTag(c.req.param('id'), data);
  if (!tag) return c.json({ error: 'Tag not found' }, 404);
  return c.json(tag);
});

tagsRouter.delete('/:id', async (c) => {
  await service.deleteTag(c.req.param('id'));
  return c.json({ success: true });
});
