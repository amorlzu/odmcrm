import type { Hono } from 'hono';
import { contactsRouter } from './contacts.js';
import { organizationsRouter } from './organizations.js';
import { dealsRouter } from './deals.js';
import { interactionsRouter } from './interactions.js';
import { tagsRouter } from './tags.js';
import { activitiesRouter } from './activities.js';
import { dashboardRouter } from './dashboard.js';
import { searchRouter } from './search.js';
import { aiRouter } from './ai.js';
import { ingestRouter } from './ingest.js';
import { settingsRouter } from './settings.js';

export function registerRoutes(app: Hono) {
  app.route('/api/contacts', contactsRouter);
  app.route('/api/organizations', organizationsRouter);
  app.route('/api/deals', dealsRouter);
  app.route('/api/interactions', interactionsRouter);
  app.route('/api/tags', tagsRouter);
  app.route('/api/activities', activitiesRouter);
  app.route('/api/dashboard', dashboardRouter);
  app.route('/api/search', searchRouter);
  app.route('/api/ai', aiRouter);
  app.route('/api/ingest', ingestRouter);
  app.route('/api/settings', settingsRouter);
}
