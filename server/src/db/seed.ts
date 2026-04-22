import 'dotenv/config';
import { db } from './connection.js';
import {
  organizations,
  contacts,
  tags,
  contactTags,
  deals,
  dealTags,
  interactions,
  activities,
} from './schema/index.js';
import { v4 as uuid } from 'uuid';

async function main() {
  const existing = await db.select().from(organizations).limit(1);
  if (existing.length > 0) {
    console.log('Database already contains data; skipping seed. Remove data/crm.db to re-seed.');
    process.exit(0);
  }

  const now = Math.floor(Date.now() / 1000);
  const inOneMonth = now + 30 * 24 * 60 * 60;

  const orgAcme = uuid();
  const orgBeta = uuid();
  const tagVip = uuid();
  const tagRenewal = uuid();
  const contactAlice = uuid();
  const contactBob = uuid();
  const dealEnterprise = uuid();
  const dealPilot = uuid();
  const interaction1 = uuid();

  await db.insert(organizations).values([
    {
      id: orgAcme,
      name: 'Acme Corp',
      website: 'https://acme.example.com',
      industry: 'Software',
      size: 'medium',
      city: 'San Francisco',
      country: 'USA',
    },
    {
      id: orgBeta,
      name: 'Beta Industries',
      website: 'https://beta.example.com',
      industry: 'Manufacturing',
      size: 'small',
      city: 'Chicago',
      country: 'USA',
    },
  ]);

  await db.insert(tags).values([
    { id: tagVip, name: 'VIP', color: '#6366f1' },
    { id: tagRenewal, name: 'Renewal', color: '#f59e0b' },
  ]);

  await db.insert(contacts).values([
    {
      id: contactAlice,
      firstName: 'Alice',
      lastName: 'Nguyen',
      email: 'alice@acme.example.com',
      title: 'VP Engineering',
      organizationId: orgAcme,
      status: 'customer',
    },
    {
      id: contactBob,
      firstName: 'Bob',
      lastName: 'Martinez',
      email: 'bob@beta.example.com',
      title: 'Operations Lead',
      organizationId: orgBeta,
      status: 'prospect',
    },
  ]);

  await db.insert(contactTags).values([
    { contactId: contactAlice, tagId: tagVip },
    { contactId: contactAlice, tagId: tagRenewal },
  ]);

  await db.insert(deals).values([
    {
      id: dealEnterprise,
      title: 'Enterprise platform license',
      value: 50000,
      currency: 'USD',
      stage: 'qualification',
      probability: 40,
      contactId: contactAlice,
      organizationId: orgAcme,
      description: 'Annual renewal with expanded seats.',
      expectedCloseDate: inOneMonth,
    },
    {
      id: dealPilot,
      title: 'Pilot rollout',
      value: 12000,
      currency: 'USD',
      stage: 'prospecting',
      probability: 20,
      contactId: contactBob,
      organizationId: orgBeta,
      description: 'Phased pilot for one facility.',
      expectedCloseDate: inOneMonth,
    },
  ]);

  await db.insert(dealTags).values([{ dealId: dealEnterprise, tagId: tagRenewal }]);

  await db.insert(interactions).values({
    id: interaction1,
    type: 'email',
    subject: 'Follow-up: Q2 roadmap',
    body: 'Thanks for the call — sending the deck we discussed.',
    contactId: contactAlice,
    organizationId: orgAcme,
    dealId: dealEnterprise,
    direction: 'outbound',
    occurredAt: now - 2 * 24 * 60 * 60,
  });

  await db.insert(activities).values([
    {
      id: uuid(),
      type: 'seed',
      description: 'Sample CRM data loaded (organizations, contacts, deals, interactions).',
      entityType: 'organization',
      entityId: orgAcme,
      metadata: JSON.stringify({ source: 'db:seed' }),
      createdAt: now,
    },
  ]);

  console.log('Seed complete: 2 organizations, 2 contacts, 2 deals, 1 interaction, tags.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
