import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { ingestTextSchema, ingestUrlSchema, ingestConfirmSchema } from '@odm-crm/shared';
import {
  extractFromFile,
  extractFromUrl,
  extractFromText,
  extractFromImage,
  confirmAndSave,
  enrichOrganization,
} from '../services/ingest.service.js';

export const ingestRouter = new Hono();

const ACCEPTED_TYPES = new Set([
  'text/csv',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/pdf',
  'image/png',
  'image/jpeg',
]);

const ACCEPTED_EXTENSIONS = new Set(['.xlsx', '.xls', '.csv', '.docx', '.pdf', '.png', '.jpg', '.jpeg', '.txt']);

// POST /api/ingest/upload — multipart file upload
ingestRouter.post('/upload', async (c) => {
  try {
    const body = await c.req.parseBody();
    const file = body['file'];

    if (!file || !(file instanceof File)) {
      return c.json({ error: 'No file provided. Use form field "file".' }, 400);
    }

    const originalName = file.name.toLowerCase();
    const ext = '.' + originalName.split('.').pop();
    const mimeType = file.type || 'application/octet-stream';

    if (!ACCEPTED_TYPES.has(mimeType) && !ACCEPTED_EXTENSIONS.has(ext)) {
      return c.json({ error: `Unsupported file type: ${mimeType}. Accepted: xlsx, xls, csv, docx, pdf, png, jpg, txt` }, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await extractFromFile(buffer, mimeType, originalName);
    return c.json(result);
  } catch (err: any) {
    return c.json({ error: 'Invalid upload request. Send a file as multipart form data.' }, 400);
  }
});

// POST /api/ingest/url — fetch & analyze URL
ingestRouter.post('/url', zValidator('json', ingestUrlSchema), async (c) => {
  const { url } = c.req.valid('json');
  try {
    const result = await extractFromUrl(url);
    return c.json(result);
  } catch (err: any) {
    return c.json({ error: err.message || 'Failed to fetch URL' }, 400);
  }
});

// POST /api/ingest/text — analyze pasted text
ingestRouter.post('/text', zValidator('json', ingestTextSchema), async (c) => {
  const { text } = c.req.valid('json');
  const result = await extractFromText(text);
  return c.json(result);
});

// POST /api/ingest/confirm — save confirmed data
ingestRouter.post('/confirm', zValidator('json', ingestConfirmSchema), async (c) => {
  const { extractionId, contacts, organizations, deals, interactions } = c.req.valid('json');
  try {
    const result = await confirmAndSave(extractionId, contacts, organizations, deals, interactions);
    return c.json(result);
  } catch (err: any) {
    return c.json({ error: err.message || 'Failed to save data' }, 500);
  }
});

// POST /api/ingest/enrich-organization — search web for company info
ingestRouter.post('/enrich-organization', async (c) => {
  const { name } = await c.req.json<{ name: string }>();
  if (!name || typeof name !== 'string' || !name.trim()) {
    return c.json({ error: 'Organization name is required.' }, 400);
  }
  try {
    const enriched = await enrichOrganization(name.trim());
    return c.json(enriched);
  } catch (err: any) {
    return c.json({ error: err.message || 'Failed to enrich organization' }, 500);
  }
});
