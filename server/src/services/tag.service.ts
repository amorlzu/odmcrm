import { db } from '../db/connection.js';
import { tags } from '../db/schema/index.js';
import { eq, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function listTags() {
  return db.select().from(tags).orderBy(tags.name);
}

export async function createTag(data: { name: string; color?: string | null }) {
  const id = uuid();
  const now = Math.floor(Date.now() / 1000);
  await db.insert(tags).values({ id, ...data, createdAt: now });
  const [tag] = await db.select().from(tags).where(eq(tags.id, id));
  return tag;
}

export async function updateTag(id: string, data: { name?: string; color?: string | null }) {
  await db.update(tags).set(data).where(eq(tags.id, id));
  const [tag] = await db.select().from(tags).where(eq(tags.id, id));
  return tag;
}

export async function deleteTag(id: string) {
  await db.delete(tags).where(eq(tags.id, id));
}
