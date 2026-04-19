import { Hono } from 'hono';
import Anthropic from '@anthropic-ai/sdk';
import { db } from '../db/connection.js';
import { contacts, interactions, deals, tags, contactTags, dealTags } from '../db/schema/index.js';
import { eq, desc } from 'drizzle-orm';

function getClient() {
  return new Anthropic();
}

export const aiRouter = new Hono();

aiRouter.post('/contact-summary', async (c) => {
  const { contactId } = await c.req.json<{ contactId: string }>();

  const [contact] = await db.select().from(contacts).where(eq(contacts.id, contactId));
  if (!contact) return c.json({ error: 'Contact not found' }, 404);

  const contactInteractions = await db.select().from(interactions)
    .where(eq(interactions.contactId, contactId))
    .orderBy(desc(interactions.occurredAt))
    .limit(50);

  const contactDeals = await db.select().from(deals)
    .where(eq(deals.contactId, contactId));

  const contactTagIds = await db.select({ tagId: contactTags.tagId }).from(contactTags)
    .where(eq(contactTags.contactId, contactId));

  const contactTagsList = contactTagIds.length > 0
    ? await db.select().from(tags).where(eq(tags.id, contactTagIds[0].tagId))
    : [];

  const crmContext = JSON.stringify({
    contact,
    interactions: contactInteractions.map(i => ({ type: i.type, subject: i.subject, body: i.body, occurredAt: i.occurredAt, direction: i.direction })),
    deals: contactDeals.map(d => ({ title: d.title, stage: d.stage, value: d.value })),
    tags: contactTagsList.map(t => t.name),
  }, null, 2);

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: 'You are a CRM assistant. Analyze the contact data and provide insights. Respond in JSON format with: summary (string), keyFacts (string[]), sentiment (positive/neutral/negative), engagementLevel (high/medium/low), suggestedActions (string[]).',
    messages: [{ role: 'user', content: `Analyze this contact and their CRM history:\n\n${crmContext}` }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return c.json(JSON.parse(cleaned));
  } catch {
    return c.json({ summary: text, keyFacts: [], sentiment: 'neutral', engagementLevel: 'medium', suggestedActions: [] });
  }
});

aiRouter.post('/deal-analysis', async (c) => {
  const { dealId } = await c.req.json<{ dealId: string }>();

  const [deal] = await db.select().from(deals).where(eq(deals.id, dealId));
  if (!deal) return c.json({ error: 'Deal not found' }, 404);

  const dealInteractions = await db.select().from(interactions)
    .where(eq(interactions.dealId, dealId))
    .orderBy(desc(interactions.occurredAt))
    .limit(30);

  let contact = null;
  if (deal.contactId) {
    [contact] = await db.select().from(contacts).where(eq(contacts.id, deal.contactId));
  }

  const crmContext = JSON.stringify({
    deal,
    contact: contact ? { firstName: contact.firstName, lastName: contact.lastName, email: contact.email, status: contact.status } : null,
    interactions: dealInteractions.map(i => ({ type: i.type, subject: i.subject, body: i.body, occurredAt: i.occurredAt })),
  }, null, 2);

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: 'You are a CRM deal analyst. Analyze the deal and provide insights. Respond in JSON format with: analysis (string), winProbability (0-100), risks (string[]), suggestions (string[]), questions (string[]).',
    messages: [{ role: 'user', content: `Analyze this deal:\n\n${crmContext}` }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return c.json(JSON.parse(cleaned));
  } catch {
    return c.json({ analysis: text, winProbability: deal.probability, risks: [], suggestions: [], questions: [] });
  }
});

aiRouter.post('/next-actions', async (c) => {
  const activeDeals = await db.select().from(deals)
    .where(eq(deals.stage, 'negotiation'))
    .limit(10);

  const recentInteractions = await db.select().from(interactions)
    .orderBy(desc(interactions.occurredAt))
    .limit(20);

  const allContacts = await db.select().from(contacts).limit(50);

  const crmContext = JSON.stringify({
    activeDeals: activeDeals.map(d => ({ id: d.id, title: d.title, stage: d.stage, value: d.value, contactId: d.contactId })),
    recentInteractions: recentInteractions.map(i => ({ contactId: i.contactId, type: i.type, subject: i.subject, occurredAt: i.occurredAt })),
    contacts: allContacts.map(c => ({ id: c.id, name: `${c.firstName} ${c.lastName}`, status: c.status })),
  }, null, 2);

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: 'You are a CRM assistant. Suggest the next best actions. Respond in JSON format with: actions (array of { entityType: "contact"|"deal", entityId: string, entityName: string, action: string, priority: "high"|"medium"|"low", reason: string }).',
    messages: [{ role: 'user', content: `Based on this CRM data, what are the most important next actions?\n\n${crmContext}` }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return c.json(JSON.parse(cleaned));
  } catch {
    return c.json({ actions: [] });
  }
});

aiRouter.post('/interaction-insights', async (c) => {
  const { interactionId } = await c.req.json<{ interactionId: string }>();

  const [interaction] = await db.select().from(interactions).where(eq(interactions.id, interactionId));
  if (!interaction) return c.json({ error: 'Interaction not found' }, 404);

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 512,
    system: 'You are a CRM assistant. Analyze this interaction and provide insights. Respond in JSON format with: sentiment (positive/neutral/negative), actionItems (string[]), followUps (string[]), keyTopics (string[]).',
    messages: [{ role: 'user', content: `Analyze this interaction:\n\n${JSON.stringify({ type: interaction.type, subject: interaction.subject, body: interaction.body, direction: interaction.direction }, null, 2)}` }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return c.json(JSON.parse(cleaned));
  } catch {
    return c.json({ sentiment: 'neutral', actionItems: [], followUps: [], keyTopics: [] });
  }
});
