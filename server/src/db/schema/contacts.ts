import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { organizations } from './organizations';

export const contacts = sqliteTable('contacts', {
  id: text('id').primaryKey(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email'),
  phone: text('phone'),
  mobile: text('mobile'),
  title: text('title'),
  organizationId: text('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
  website: text('website'),
  linkedinUrl: text('linkedin_url'),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  zip: text('zip'),
  country: text('country'),
  notes: text('notes'),
  source: text('source'),
  status: text('status', { enum: ['active', 'inactive', 'lead', 'prospect', 'customer', 'churned'] }).notNull().default('lead'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});
