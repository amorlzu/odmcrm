import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { contactCreateSchema, contactUpdateSchema, contactListQuerySchema } from '@odm-crm/shared';
import * as service from '../services/contact.service.js';
import * as activityService from '../services/activity.service.js';

export const contactsRouter = new Hono();

contactsRouter.get('/', zValidator('query', contactListQuerySchema), async (c) => {
  const query = c.req.valid('query');
  const result = await service.listContacts(query);
  return c.json(result);
});

contactsRouter.get('/:id', async (c) => {
  const contact = await service.getContact(c.req.param('id'));
  if (!contact) return c.json({ error: 'Contact not found' }, 404);
  return c.json(contact);
});

contactsRouter.post('/', zValidator('json', contactCreateSchema), async (c) => {
  const data = c.req.valid('json');
  const contact = await service.createContact(data);
  await activityService.logActivity({
    type: 'contact_created',
    description: `Contact ${contact!.firstName} ${contact!.lastName} created`,
    entityType: 'contact',
    entityId: contact!.id,
  });
  return c.json(contact, 201);
});

contactsRouter.patch('/:id', zValidator('json', contactUpdateSchema), async (c) => {
  const data = c.req.valid('json');
  const contact = await service.updateContact(c.req.param('id'), data);
  if (!contact) return c.json({ error: 'Contact not found' }, 404);
  await activityService.logActivity({
    type: 'contact_updated',
    description: `Contact ${contact.firstName} ${contact.lastName} updated`,
    entityType: 'contact',
    entityId: contact.id,
  });
  return c.json(contact);
});

contactsRouter.delete('/:id', async (c) => {
  await service.deleteContact(c.req.param('id'));
  return c.json({ success: true });
});

contactsRouter.post('/:id/tags', async (c) => {
  const { tagIds } = await c.req.json<{ tagIds: string[] }>();
  await service.addTagsToContact(c.req.param('id'), tagIds);
  return c.json({ success: true });
});

contactsRouter.delete('/:id/tags/:tagId', async (c) => {
  await service.removeTagFromContact(c.req.param('id'), c.req.param('tagId'));
  return c.json({ success: true });
});
