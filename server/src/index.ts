import 'dotenv/config';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { serve } from '@hono/node-server';
import { registerRoutes } from './routes/index.js';

const app = new Hono();

app.use('*', cors());
app.use('*', logger());

app.get('/api/health', (c) => c.json({ status: 'ok', timestamp: Date.now() }));

registerRoutes(app);

const port = Number(process.env.PORT) || 3001;

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server running at http://localhost:${info.port}`);
});

export type AppType = typeof app;
