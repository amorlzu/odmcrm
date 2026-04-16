import { db } from '../db/connection.js';
import { contacts, contactTags } from '../db/schema/index.js';
import { eq, and, or, like, desc, asc, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

export async function listContacts(query: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  organizationId?: string;
  tagId?: string;
  sort?: string;
  order?: string;
}) {
  const { page = 1, limit = 20, search, status, organizationId, tagId, sort = 'createdAt', order = 'desc' } = query;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (status) conditions.push(eq(contacts.status, status));
  if (organizationId) conditions.push(eq(contacts.organizationId, organizationId));
  if (search) {
    conditions.push(
      or(
        like(contacts.firstName, `%${search}%`),
        like(contacts.lastName, `%${search}%`),
        like(contacts.email, `%${search}%`),
        like(contacts.phone, `%${search}%`),
      )!
    );
  }
  if (tagId) {
    conditions.push(sql`${contacts.id} IN (SELECT contact_id FROM contact_tags WHERE tag_id = ${tagId})`);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const orderBy = order === 'asc' ? asc(contacts[sort as keyof typeof contacts] as any) : desc(contacts[sort as keyof typeof contacts] as any);

  const [rows, countResult] = await Promise.all([
    db.select().from(contacts).where(where).orderBy(orderBy).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(contacts).where(where),
  ]);

  return { data: rows, total: countResult[0].count, page, limit };
}

export async function getContact(id: string) {
  const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
  if (!contact) return null;

  const tags = await db
    .select({ id: contactTags.tagId })
    .from(contactTags)
    .where(eq(contactTags.contactId, id));

  return { ...contact, tagIds: tags.map((t) => t.id) };
}

export async function createContact(data: Record<string, any>) {
  const id = uuid();
  const now = Math.floor(Date.now() / 1000);
  await db.insert(contacts).values({ id, ...data, createdAt: now, updatedAt: now });
  return getContact(id);
}

export async function updateContact(id: string, data: Record<string, any>) {
  const now = Math.floor(Date.now() / 1000);
  await db.update(contacts).set({ ...data, updatedAt: now }).where(eq(contacts.id, id));
  return getContact(id);
}

export async function deleteContact(id: string) {
  await db.delete(contacts).where(eq(contacts.id, id));
}

export async function addTagsToContact(contactId: string, tagIds: string[]) {
  await db.insert(contactTags).values(tagIds.map((tagId) => ({ contactId, tagId }))).onConflictDoNothing();
}

export async function removeTagFromContact(contactId: string, tagId: string) {
  await db.delete(contactTags).where(and(eq(contactTags.contactId, contactId), eq(contactTags.tagId, tagId)));
}
