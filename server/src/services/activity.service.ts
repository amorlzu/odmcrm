import { db } from '../db/connection.js';
import { activities } from '../db/schema/index.js';
import { eq, desc, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function logActivity(data: {
  type: string;
  description: string;
  entityType: string;
  entityId: string;
  metadata?: string;
}) {
  const id = uuid();
  const now = Math.floor(Date.now() / 1000);
  await db.insert(activities).values({ id, ...data, createdAt: now });
}

export async function listActivities(query: {
  page?: number;
  limit?: number;
  entityType?: string;
  entityId?: string;
}) {
  const { page = 1, limit = 20, entityType, entityId } = query;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (entityType) conditions.push(eq(activities.entityType, entityType as any));
  if (entityId) conditions.push(eq(activities.entityId, entityId));

  const where = conditions.length > 0 ? (conditions.length === 1 ? conditions[0] : sql`${conditions.join(' AND ')}`) : undefined;

  const [rows, countResult] = await Promise.all([
    db.select().from(activities).where(where).orderBy(desc(activities.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(activities).where(where),
  ]);

  return { data: rows, total: countResult[0].count, page, limit };
}
