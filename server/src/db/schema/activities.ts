import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const activities = sqliteTable('activities', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  description: text('description').notNull(),
  entityType: text('entity_type', { enum: ['contact', 'organization', 'deal', 'interaction'] }).notNull(),
  entityId: text('entity_id').notNull(),
  metadata: text('metadata'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});
