import { db } from '../db/connection.js';
import { deals, dealTags } from '../db/schema/index.js';
import { eq, and, or, like, desc, asc, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function listDeals(query: {
  page?: number;
  limit?: number;
  stage?: string;
  contactId?: string;
  organizationId?: string;
  sort?: string;
  order?: string;
}) {
  const { page = 1, limit = 20, stage, contactId, organizationId, sort = 'createdAt', order = 'desc' } = query;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (stage) conditions.push(eq(deals.stage, stage as any));
  if (contactId) conditions.push(eq(deals.contactId, contactId));
  if (organizationId) conditions.push(eq(deals.organizationId, organizationId));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const orderBy = order === 'asc' ? asc(deals[sort as keyof typeof deals] as any) : desc(deals[sort as keyof typeof deals] as any);

  const [rows, countResult] = await Promise.all([
    db.select().from(deals).where(where).orderBy(orderBy).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(deals).where(where),
  ]);

  return { data: rows, total: countResult[0].count, page, limit };
}

export async function getDeal(id: string) {
  const [deal] = await db.select().from(deals).where(eq(deals.id, id));
  if (!deal) return null;

  const tags = await db.select({ id: dealTags.tagId }).from(dealTags).where(eq(dealTags.dealId, id));
  return { ...deal, tagIds: tags.map((t) => t.id) };
}

export async function createDeal(data: Record<string, any>) {
  const id = uuid();
  const now = Math.floor(Date.now() / 1000);
  await db.insert(deals).values({ id, ...data, createdAt: now, updatedAt: now });
  return getDeal(id);
}

export async function updateDeal(id: string, data: Record<string, any>) {
  const now = Math.floor(Date.now() / 1000);
  await db.update(deals).set({ ...data, updatedAt: now }).where(eq(deals.id, id));
  return getDeal(id);
}

export async function deleteDeal(id: string) {
  await db.delete(deals).where(eq(deals.id, id));
}

export async function getPipelineSummary() {
  const result = await db
    .select({
      stage: deals.stage,
      count: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(${deals.value}), 0)`,
    })
    .from(deals)
    .groupBy(deals.stage);
  return result;
}

export async function addTagsToDeal(dealId: string, tagIds: string[]) {
  await db.insert(dealTags).values(tagIds.map((tagId) => ({ dealId, tagId }))).onConflictDoNothing();
}

export async function removeTagFromDeal(dealId: string, tagId: string) {
  await db.delete(dealTags).where(and(eq(dealTags.dealId, dealId), eq(dealTags.tagId, tagId)));
}
