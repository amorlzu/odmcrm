import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const aiCache = sqliteTable('ai_cache', {
  id: text('id').primaryKey(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  cacheKey: text('cache_key').notNull(),
  response: text('response').notNull(),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch())`),
});
