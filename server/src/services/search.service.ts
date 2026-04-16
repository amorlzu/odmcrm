import { db } from '../db/connection.js';
import { contacts, organizations, deals } from '../db/schema/index.js';
import { like, or, sql } from 'drizzle-orm';

export async function globalSearch(query: string) {
  if (!query || query.trim().length === 0) {
    return { contacts: [], organizations: [], deals: [] };
  }

  const term = `%${query.trim()}%`;

  const [contactResults, orgResults, dealResults] = await Promise.all([
    db.select({ id: contacts.id, firstName: contacts.firstName, lastName: contacts.lastName, email: contacts.email })
      .from(contacts)
      .where(or(like(contacts.firstName, term), like(contacts.lastName, term), like(contacts.email, term)))
      .limit(10),
    db.select({ id: organizations.id, name: organizations.name, industry: organizations.industry })
      .from(organizations)
      .where(or(like(organizations.name, term), like(organizations.industry, term)))
      .limit(10),
    db.select({ id: deals.id, title: deals.title, stage: deals.stage, value: deals.value })
      .from(deals)
      .where(or(like(deals.title, term), like(deals.description, term)))
      .limit(10),
  ]);

  return { contacts: contactResults, organizations: orgResults, deals: dealResults };
}
