import { db } from '../db/connection.js';
import { organizations } from '../db/schema/index.js';
import { eq, and, or, like, desc, asc, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function listOrganizations(query: {
  page?: number;
  limit?: number;
  search?: string;
  industry?: string;
  size?: string;
}) {
  const { page = 1, limit = 20, search, industry, size } = query;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (industry) conditions.push(eq(organizations.industry, industry));
  if (size) conditions.push(eq(organizations.size, size));
  if (search) {
    conditions.push(or(like(organizations.name, `%${search}%`), like(organizations.industry, `%${search}%`))!);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countResult] = await Promise.all([
    db.select().from(organizations).where(where).orderBy(desc(organizations.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(organizations).where(where),
  ]);

  return { data: rows, total: countResult[0].count, page, limit };
}

export async function getOrganization(id: string) {
  const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
  return org || null;
}

export async function createOrganization(data: Record<string, any>) {
  const id = uuid();
  const now = Math.floor(Date.now() / 1000);
  await db.insert(organizations).values({ id, ...data, createdAt: now, updatedAt: now });
  return getOrganization(id);
}

export async function updateOrganization(id: string, data: Record<string, any>) {
  const now = Math.floor(Date.now() / 1000);
  await db.update(organizations).set({ ...data, updatedAt: now }).where(eq(organizations.id, id));
  return getOrganization(id);
}

export async function deleteOrganization(id: string) {
  await db.delete(organizations).where(eq(organizations.id, id));
}
