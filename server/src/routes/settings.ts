import { Hono } from 'hono';
import Anthropic from '@anthropic-ai/sdk';
import fs from 'fs';
import path from 'path';

export const settingsRouter = new Hono();

// Resolve the .env file path (project root, one level up from server/)
const envPath = path.resolve(process.cwd(), '../.env');

function readEnvFile(): Record<string, string> {
  const env: Record<string, string> = {};
  try {
    const content = fs.readFileSync(envPath, 'utf-8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex > 0) {
        const key = trimmed.slice(0, eqIndex).trim();
        const value = trimmed.slice(eqIndex + 1).trim();
        env[key] = value;
      }
    }
  } catch {
    // .env doesn't exist yet
  }
  return env;
}

function writeEnvFile(env: Record<string, string>) {
  const lines = Object.entries(env).map(([k, v]) => `${k}=${v}`);
  fs.writeFileSync(envPath, lines.join('\n') + '\n');
}

// GET /api/settings — return current settings (API key masked)
settingsRouter.get('/', (c) => {
  const key = process.env.ANTHROPIC_API_KEY || '';
  const masked = key.length > 8
    ? key.slice(0, 4) + '...' + key.slice(-4)
    : key ? '****' : '';

  return c.json({
    anthropicApiKey: masked,
    hasApiKey: !!key && key !== 'your-api-key-here',
  });
});

// POST /api/settings/api-key — update the Anthropic API key
settingsRouter.post('/api-key', async (c) => {
  const { apiKey } = await c.req.json<{ apiKey: string }>();

  if (!apiKey || typeof apiKey !== 'string') {
    return c.json({ error: 'API key is required.' }, 400);
  }

  // Update process.env for current session
  process.env.ANTHROPIC_API_KEY = apiKey.trim();

  // Persist to .env file
  const env = readEnvFile();
  env['ANTHROPIC_API_KEY'] = apiKey.trim();
  writeEnvFile(env);

  const masked = apiKey.trim().slice(0, 4) + '...' + apiKey.trim().slice(-4);
  return c.json({ anthropicApiKey: masked, hasApiKey: true });
});

// POST /api/settings/test-api-key — verify the current key works
settingsRouter.post('/test-api-key', async (c) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === 'your-api-key-here') {
    return c.json({ success: false, error: 'No API key configured.' });
  }

  try {
    const client = new Anthropic();
    await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Reply with just: ok' }],
    });
    return c.json({ success: true });
  } catch (err: any) {
    const msg = err.status === 401 ? 'Invalid API key.' : err.message || 'Connection failed.';
    return c.json({ success: false, error: msg });
  }
});
