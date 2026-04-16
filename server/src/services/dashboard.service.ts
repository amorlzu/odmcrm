import { db } from '../db/connection.js';
import { contacts, deals, interactions, activities } from '../db/schema/index.js';
import { eq, sql, and, ne, desc } from 'drizzle-orm';

export async function getDashboardMetrics() {
  const [contactCount] = await db.select({ count: sql<number>`count(*)` }).from(contacts);
  const [activeDeals] = await db.select({ count: sql<number>`count(*)` }).from(deals).where(sql`${deals.stage} NOT IN ('closed_won', 'closed_lost')`);
  const [pipelineValue] = await db.select({ total: sql<number>`coalesce(sum(${deals.value}), 0)` }).from(deals).where(sql`${deals.stage} NOT IN ('closed_won', 'closed_lost')`);
  const [wonDeals] = await db.select({ count: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${deals.value}), 0)` }).from(deals).where(eq(deals.stage, 'closed_won'));
  const [interactionCount] = await db.select({ count: sql<number>`count(*)` }).from(interactions);

  return {
    totalContacts: contactCount.count,
    activeDeals: activeDeals.count,
    pipelineValue: pipelineValue.total,
    wonDealsCount: wonDeals.count,
    wonDealsValue: wonDeals.total,
    totalInteractions: interactionCount.count,
  };
}

export async function getPipelineByStage() {
  return db
    .select({
      stage: deals.stage,
      count: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(${deals.value}), 0)`,
    })
    .from(deals)
    .groupBy(deals.stage);
}

export async function getRecentActivities(limit = 10) {
  return db.select().from(activities).orderBy(desc(activities.createdAt)).limit(limit);
}
