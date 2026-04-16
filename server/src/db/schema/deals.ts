import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { contacts } from './contacts';
import { organizations } from './organizations';

export const deals = sqliteTable('deals', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  value: integer('value').notNull().default(0),
  currency: text('currency').notNull().default('USD'),
  stage: text('stage', { enum: ['prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] }).notNull().default('prospecting'),
  probability: integer('probability').notNull().default(0),
  contactId: text('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  organizationId: text('organization_id').references(() => organizations.id, { onDelete: 'set null' }),
  assignedTo: text('assigned_to'),
  description: text('description'),
  expectedCloseDate: integer('expected_close_date'),
  actualCloseDate: integer('actual_close_date'),
  lostReason: text('lost_reason'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});
