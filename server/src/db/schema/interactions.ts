import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { contacts } from './contacts';
import { organizations } from './organizations';
import { deals } from './deals';

export const interactions = sqliteTable('interactions', {
  id: text('id').primaryKey(),
  type: text('type', { enum: ['email', 'call', 'meeting', 'note', 'task', 'message'] }).notNull(),
  subject: text('subject').notNull(),
  body: text('body'),
  contactId: text('contact_id').references(() => contacts.id, { onDelete: 'cascade' }),
  organizationId: text('organization_id').references(() => organizations.id, { onDelete: 'cascade' }),
  dealId: text('deal_id').references(() => deals.id, { onDelete: 'cascade' }),
  direction: text('direction', { enum: ['inbound', 'outbound', 'n/a'] }).notNull().default('n/a'),
  duration: integer('duration'),
  occurredAt: integer('occurred_at').notNull().default(sql`(unixepoch())`),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
});
