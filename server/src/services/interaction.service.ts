import { db } from '../db/connection.js';
import { interactions } from '../db/schema/index.js';
import { eq, and, desc, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function listInteractions(query: {
  page?: number;
  limit?: number;
  contactId?: string;
  organizationId?: string;
  dealId?: string;
  type?: string;
}) {
  const { page = 1, limit = 20, contactId, organizationId, dealId, type } = query;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (contactId) conditions.push(eq(interactions.contactId, contactId));
  if (organizationId) conditions.push(eq(interactions.organizationId, organizationId));
  if (dealId) conditions.push(eq(interactions.dealId, dealId));
  if (type) conditions.push(eq(interactions.type, type as any));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countResult] = await Promise.all([
    db.select().from(interactions).where(where).orderBy(desc(interactions.occurredAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(interactions).where(where),
  ]);

  return { data: rows, total: countResult[0].count, page, limit };
}

export async function getInteraction(id: string) {
  const [interaction] = await db.select().from(interactions).where(eq(interactions.id, id));
  return interaction || null;
}

export async function createInteraction(data: Record<string, any>) {
  const id = uuid();
  const now = Math.floor(Date.now() / 1000);
  const occurredAt = data.occurredAt || now;
  await db.insert(interactions).values({ id, ...data, occurredAt, createdAt: now, updatedAt: now });
  return getInteraction(id);
}

export async function updateInteraction(id: string, data: Record<string, any>) {
  const now = Math.floor(Date.now() / 1000);
  await db.update(interactions).set({ ...data, updatedAt: now }).where(eq(interactions.id, id));
  return getInteraction(id);
}

export async function deleteInteraction(id: string) {
  await db.delete(interactions).where(eq(interactions.id, id));
}
