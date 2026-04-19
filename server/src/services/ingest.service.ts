import Anthropic from '@anthropic-ai/sdk';
import { db } from '../db/connection.js';
import { contacts, organizations, deals, interactions } from '../db/schema/index.js';
import { eq, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import * as xlsx from 'xlsx';
import * as mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import sharp from 'sharp';

function getClient() {
  return new Anthropic();
}

const MAX_IMAGE_DIMENSION = 1568; // Claude Vision optimal size

async function resizeImageIfNeeded(buffer: Buffer): Promise<{ buffer: Buffer; originalSize: string; resizedTo: string }> {
  const meta = await sharp(buffer).metadata();
  const origW = meta.width || 0;
  const origH = meta.height || 0;
  const originalSize = `${origW}x${origH}`;

  if (origW <= MAX_IMAGE_DIMENSION && origH <= MAX_IMAGE_DIMENSION) {
    return { buffer, originalSize, resizedTo: originalSize };
  }

  const resized = await sharp(buffer)
    .resize(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();

  const newMeta = await sharp(resized).metadata();
  const resizedTo = `${newMeta.width}x${newMeta.height}`;
  return { buffer: resized, originalSize, resizedTo };
}

import type {
  ExtractedData,
  ExtractedContact,
  ExtractedOrganization,
  ExtractedDeal,
  ExtractedInteraction,
  IngestConfirmResponse,
} from '@odm-crm/shared';

const EXTRACTION_SYSTEM_PROMPT = `You are a CRM data extraction assistant. Extract structured CRM entities from the provided content.

Return a JSON object with exactly this shape:
{
  "contacts": [{ "firstName": string, "lastName": string, "email": string|null, "phone": string|null, "title": string|null, "organization": string|null, "notes": string|null }],
  "organizations": [{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }],
  "deals": [{ "title": string, "value": number (in dollars, not cents), "stage": "prospecting"|"qualification"|"proposal"|"negotiation"|"closed_won"|"closed_lost"|null, "contactName": string|null, "organizationName": string|null, "description": string|null }],
  "interactions": [{ "type": "email"|"call"|"meeting"|"note"|"task"|"message", "subject": string, "body": string|null, "contactName": string|null, "occurredAt": "YYYY-MM-DD" string or null }],
  "rawSummary": "Brief description of what was found in the data"
}

Rules:
- Extract only real/meaningful data. Do not hallucinate.
- Deal values must be in whole dollars (e.g., 50000 not 5000000).
- If a field is unknown, use null.
- Contact names should be split into firstName and lastName.
- The organization field on contacts refers to the company name (not an ID).
- The contactName and organizationName on deals refer to names (not IDs).
- Only include entities that have enough information to be useful.
- Return valid JSON only, no markdown fences.`;

// --- Image classification and type-specific extraction ---

type ImageType = 'business_card' | 'table_list' | 'document' | 'screenshot' | 'other';

const IMAGE_TYPE_PROMPTS: Record<ImageType, string> = {
  business_card: `You are reading a business card. The card may contain text in multiple languages (English, Korean, Chinese, Japanese, etc.). Extract all contact information precisely.

CRITICAL RULES:
- ONLY extract data visible on the card. Do NOT guess or fill in missing fields.
- A business card typically has ONE contact and ONE organization.
- Read ALL text carefully, including non-English text. Translate non-English fields to English in the output.
- For names: if the card has both an English name and a non-English name, prefer the English name. If only a non-English name exists, transliterate it.
- For job title: translate to English if in another language.
- For organization name: use the English name if available, otherwise transliterate.
- Look for: person name, job title, company name, phone numbers, email, website, address.
- Phone numbers may be labeled as mobile, cell, office, direct, fax — extract the main phone.
- Leave deals and interactions as empty arrays (a business card does not contain deals or interactions).

Return a JSON object with exactly this shape:
{
  "contacts": [{ "firstName": string, "lastName": string, "email": string|null, "phone": string|null, "title": string|null, "organization": string|null, "notes": string|null }],
  "organizations": [{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }],
  "deals": [],
  "interactions": [],
  "rawSummary": "Brief description of the card"
}
- If a field is unknown, use null.
- Return valid JSON only, no markdown fences.`,

  table_list: `You are reading a table or list of contacts/companies. Extract EVERY row — do not skip any entry.

CRITICAL RULES:
- ONLY extract data that is explicitly visible. Do NOT infer, guess, or hallucinate.
- Extract ALL rows from the table. Count them and make sure none are missed.
- Pay attention to column headers and map each column to the correct field.
- If the table only has contact info, leave deals and interactions as empty arrays.
- If a cell is empty or unreadable, use null.

Return a JSON object with exactly this shape:
{
  "contacts": [{ "firstName": string, "lastName": string, "email": string|null, "phone": string|null, "title": string|null, "organization": string|null, "notes": string|null }],
  "organizations": [{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }],
  "deals": [{ "title": string, "value": number, "stage": string|null, "contactName": string|null, "organizationName": string|null, "description": string|null }],
  "interactions": [{ "type": string, "subject": string, "body": string|null, "contactName": string|null, "occurredAt": string|null }],
  "rawSummary": "Brief description of what was found"
}
- Return valid JSON only, no markdown fences.`,

  document: `You are reading a document (letter, contract, email, report). Extract all CRM-relevant data.

CRITICAL RULES:
- ONLY extract data that is explicitly in the document. Do NOT hallucinate.
- Only include entity types that the document actually contains.
- Extract all people mentioned, their roles, companies, and contact details.

Return a JSON object with exactly this shape:
{
  "contacts": [{ "firstName": string, "lastName": string, "email": string|null, "phone": string|null, "title": string|null, "organization": string|null, "notes": string|null }],
  "organizations": [{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }],
  "deals": [{ "title": string, "value": number (in dollars), "stage": string|null, "contactName": string|null, "organizationName": string|null, "description": string|null }],
  "interactions": [{ "type": "email"|"call"|"meeting"|"note"|"task"|"message", "subject": string, "body": string|null, "contactName": string|null, "occurredAt": "YYYY-MM-DD" string or null }],
  "rawSummary": "Brief description of what was found"
}
- If a field is unknown, use null.
- Return valid JSON only, no markdown fences.`,

  screenshot: `You are reading a screenshot (app, email client, CRM, website). Extract all CRM-relevant data visible on screen.

CRITICAL RULES:
- ONLY extract data that is visible in the screenshot. Do NOT hallucinate.
- Include all visible contacts, organizations, deals, or interactions.

Return a JSON object with exactly this shape:
{
  "contacts": [{ "firstName": string, "lastName": string, "email": string|null, "phone": string|null, "title": string|null, "organization": string|null, "notes": string|null }],
  "organizations": [{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }],
  "deals": [{ "title": string, "value": number, "stage": string|null, "contactName": string|null, "organizationName": string|null, "description": string|null }],
  "interactions": [{ "type": string, "subject": string, "body": string|null, "contactName": string|null, "occurredAt": string|null }],
  "rawSummary": "Brief description of what was found"
}
- If a field is unknown, use null.
- Return valid JSON only, no markdown fences.`,

  other: `You are reading an image that may contain CRM-relevant data. Carefully read all text and extract it.

CRITICAL RULES:
- ONLY extract data that is explicitly visible. Do NOT guess or hallucinate.
- Only include entity types that the image actually contains.

Return a JSON object with exactly this shape:
{
  "contacts": [{ "firstName": string, "lastName": string, "email": string|null, "phone": string|null, "title": string|null, "organization": string|null, "notes": string|null }],
  "organizations": [{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }],
  "deals": [{ "title": string, "value": number, "stage": string|null, "contactName": string|null, "organizationName": string|null, "description": string|null }],
  "interactions": [{ "type": string, "subject": string, "body": string|null, "contactName": string|null, "occurredAt": string|null }],
  "rawSummary": "Brief description of what was found"
}
- If a field is unknown, use null.
- Return valid JSON only, no markdown fences.`,
};

async function classifyImage(base64Data: string, mediaType: 'image/png' | 'image/jpeg'): Promise<ImageType> {
  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 32,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: mediaType, data: base64Data },
        },
        {
          type: 'text',
          text: 'Classify this image into exactly one category. The image may contain text in any language (English, Korean, Chinese, Japanese, etc.). Reply with ONLY one word:\n- "business_card" if it shows a business card (one person\'s contact info, may have company logo)\n- "table_list" if it shows a spreadsheet, table, or list with multiple rows of data\n- "document" if it shows a letter, contract, email, or report\n- "screenshot" if it shows an app screenshot, email client, or website\n- "other" for anything else',
        },
      ],
    }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text.trim().toLowerCase() : '';
  if (text.includes('business_card')) return 'business_card';
  if (text.includes('table_list')) return 'table_list';
  if (text.includes('document')) return 'document';
  if (text.includes('screenshot')) return 'screenshot';
  return 'other';
}

const EMPTY_EXTRACTION: ExtractedData = {
  contacts: [],
  organizations: [],
  deals: [],
  interactions: [],
  rawSummary: 'No data could be extracted.',
};

// In-memory store for extractions pending confirmation
const pendingExtractions = new Map<string, ExtractedData>();

function parseClaudeResponse(text: string): ExtractedData {
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return {
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      organizations: Array.isArray(parsed.organizations) ? parsed.organizations : [],
      deals: Array.isArray(parsed.deals) ? parsed.deals : [],
      interactions: Array.isArray(parsed.interactions) ? parsed.interactions : [],
      rawSummary: parsed.rawSummary || 'Data extracted successfully.',
    };
  } catch {
    return { ...EMPTY_EXTRACTION };
  }
}

export async function extractFromText(text: string): Promise<{ extractionId: string; extractedData: ExtractedData }> {
  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: EXTRACTION_SYSTEM_PROMPT,
    messages: [{ role: 'user', content: `Extract CRM data from the following content:\n\n${text}` }],
  });

  const responseText = response.content[0].type === 'text' ? response.content[0].text : '';
  const extractedData = parseClaudeResponse(responseText);
  const extractionId = uuid();
  pendingExtractions.set(extractionId, extractedData);
  return { extractionId, extractedData };
}

export async function extractFromImage(buffer: Buffer, mediaType: 'image/png' | 'image/jpeg'): Promise<{ extractionId: string; extractedData: ExtractedData; debug: { imageType: string; originalSize: string; resizedTo: string; visionDescription: string } }> {
  console.log(`[ingest] extractFromImage: input buffer=${buffer.length} bytes, mediaType=${mediaType}`);

  // Resize large images for better OCR quality
  const { buffer: processedBuffer, originalSize, resizedTo } = await resizeImageIfNeeded(buffer);
  const base64Data = processedBuffer.toString('base64');
  // sharp outputs JPEG, so always use image/jpeg after resizing
  const effectiveMediaType: 'image/png' | 'image/jpeg' = resizedTo !== originalSize ? 'image/jpeg' : mediaType;

  console.log(`[ingest] resized: ${originalSize} -> ${resizedTo}, base64 length=${base64Data.length}, mediaType=${effectiveMediaType}`);

  // Pass 1: classify image type (fast, cheap with Haiku)
  const imageType = await classifyImage(base64Data, effectiveMediaType);
  console.log(`[ingest] classified as: ${imageType}`);

  // Pass 1.5: get a plain-text description of what Claude sees (for debug)
  const descResponse = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 256,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: effectiveMediaType, data: base64Data } },
        { type: 'text', text: 'Describe exactly what text you can see in this image. Include all names, titles, companies, phone numbers, emails, and any other text. If text is in a non-English language (Korean, Chinese, Japanese, etc.), include both the original text and an English translation. Be thorough and literal.' },
      ],
    }],
  });
  const visionDescription = descResponse.content[0].type === 'text' ? descResponse.content[0].text : '';

  // Pass 2: extract with type-specific prompt (Sonnet)
  const systemPrompt = IMAGE_TYPE_PROMPTS[imageType];
  const userHints: Record<ImageType, string> = {
    business_card: 'Read all text on this business card carefully, including any non-English text. Extract the person\'s name, title, company, phone, email, and any other contact details. Translate non-English fields to English.',
    table_list: 'Read every row in this table/list. Extract ALL entries — do not skip any rows. Map columns to the correct fields.',
    document: 'Read this document and extract all people, companies, and any deal or interaction details mentioned.',
    screenshot: 'Read all visible text in this screenshot and extract any CRM-relevant data.',
    other: 'Read all text in this image and extract any CRM-relevant data. Only include what is actually visible.',
  };

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: effectiveMediaType, data: base64Data },
        },
        {
          type: 'text',
          text: userHints[imageType],
        },
      ],
    }],
  });

  const responseText = response.content[0].type === 'text' ? response.content[0].text : '';
  const extractedData = parseClaudeResponse(responseText);
  const extractionId = uuid();
  pendingExtractions.set(extractionId, extractedData);
  return {
    extractionId,
    extractedData,
    debug: {
      imageType,
      originalSize,
      resizedTo,
      visionDescription,
    },
  };
}

export async function extractFromFile(buffer: Buffer, mimeType: string, originalName: string): Promise<{ extractionId: string; extractedData: ExtractedData; debug?: { imageType: string; originalSize: string; resizedTo: string; visionDescription: string } }> {
  // Handle images directly with vision
  if (mimeType === 'image/png' || mimeType === 'image/jpeg') {
    const mediaType = mimeType as 'image/png' | 'image/jpeg';
    return extractFromImage(buffer, mediaType);
  }

  let text = '';

  if (mimeType === 'text/csv' || originalName.endsWith('.csv')) {
    const wb = xlsx.read(buffer, { type: 'buffer' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    text = xlsx.utils.sheet_to_csv(sheet);
  } else if (mimeType.includes('spreadsheet') || originalName.match(/\.xlsx?$/i)) {
    const wb = xlsx.read(buffer, { type: 'buffer' });
    for (const name of wb.SheetNames) {
      text += `--- Sheet: ${name} ---\n`;
      text += xlsx.utils.sheet_to_csv(wb.Sheets[name]);
      text += '\n\n';
    }
  } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || originalName.endsWith('.docx')) {
    const result = await mammoth.extractRawText({ buffer });
    text = result.value;
  } else if (mimeType === 'application/pdf' || originalName.endsWith('.pdf')) {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    const result = await parser.getText();
    text = result.text;
    await parser.destroy();
  } else if (mimeType.startsWith('text/') || originalName.endsWith('.txt')) {
    text = buffer.toString('utf-8');
  } else {
    // Try reading as text
    text = buffer.toString('utf-8');
  }

  if (!text.trim()) {
    const extractionId = uuid();
    const emptyResult = { ...EMPTY_EXTRACTION, rawSummary: 'No text could be extracted from the file.' };
    pendingExtractions.set(extractionId, emptyResult);
    return { extractionId, extractedData: emptyResult };
  }

  return extractFromText(text);
}

export async function extractFromUrl(url: string): Promise<{ extractionId: string; extractedData: ExtractedData }> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CRM-Bot/1.0)' },
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch URL: ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  // Strip HTML tags to get plain text
  const text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) {
    const extractionId = uuid();
    const emptyResult = { ...EMPTY_EXTRACTION, rawSummary: 'No content could be extracted from the URL.' };
    pendingExtractions.set(extractionId, emptyResult);
    return { extractionId, extractedData: emptyResult };
  }

  return extractFromText(text);
}

export async function confirmAndSave(
  extractionId: string,
  contactsData: ExtractedContact[],
  organizationsData: ExtractedOrganization[],
  dealsData: ExtractedDeal[],
  interactionsData: ExtractedInteraction[],
): Promise<IngestConfirmResponse> {
  // Remove from pending
  pendingExtractions.delete(extractionId);

  const now = Math.floor(Date.now() / 1000);
  const result: IngestConfirmResponse = { contacts: [], organizations: [], deals: [], interactions: [] };

  // 1. Organizations first (contacts/deals reference them)
  const orgNameToId = new Map<string, string>();

  for (const org of organizationsData) {
    // Check if org already exists (case-insensitive)
    const [existing] = await db.select().from(organizations)
      .where(sql`LOWER(${organizations.name}) = LOWER(${org.name})`)
      .limit(1);

    let orgId: string;
    if (existing) {
      orgId = existing.id;
    } else {
      orgId = uuid();
      await db.insert(organizations).values({
        id: orgId,
        name: org.name,
        website: org.website || null,
        industry: org.industry || null,
        size: (org.size as any) || null,
        phone: org.phone || null,
        createdAt: now,
        updatedAt: now,
      });
    }
    orgNameToId.set(org.name.toLowerCase(), orgId);
    result.organizations.push({ id: orgId, name: org.name });
  }

  // 2. Contacts — resolve org name to ID
  const contactNameToId = new Map<string, string>();

  for (const c of contactsData) {
    const contactId = uuid();
    let orgId: string | null = null;

    if (c.organization) {
      // Check if we just created/found this org
      orgId = orgNameToId.get(c.organization.toLowerCase()) || null;

      // If not found, look up existing org by name
      if (!orgId) {
        const [existingOrg] = await db.select().from(organizations)
          .where(sql`LOWER(${organizations.name}) = LOWER(${c.organization})`)
          .limit(1);
        if (existingOrg) {
          orgId = existingOrg.id;
        } else {
          // Create the org
          const newOrgId = uuid();
          await db.insert(organizations).values({
            id: newOrgId,
            name: c.organization,
            createdAt: now,
            updatedAt: now,
          });
          orgNameToId.set(c.organization.toLowerCase(), newOrgId);
          orgId = newOrgId;
          result.organizations.push({ id: newOrgId, name: c.organization });
        }
      }
    }

    await db.insert(contacts).values({
      id: contactId,
      firstName: c.firstName,
      lastName: c.lastName,
      email: c.email || null,
      phone: c.phone || null,
      title: c.title || null,
      organizationId: orgId,
      notes: c.notes || null,
      status: 'lead',
      createdAt: now,
      updatedAt: now,
    });

    const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
    contactNameToId.set(fullName, contactId);
    result.contacts.push({ id: contactId, firstName: c.firstName, lastName: c.lastName });
  }

  // 3. Deals — resolve contact/org names to IDs, convert value to cents
  for (const d of dealsData) {
    const dealId = uuid();
    let contactId: string | null = null;
    let orgId: string | null = null;

    if (d.contactName) {
      contactId = contactNameToId.get(d.contactName.toLowerCase()) || null;
      if (!contactId) {
        // Try partial match
        for (const [name, id] of contactNameToId) {
          if (name.includes(d.contactName.toLowerCase()) || d.contactName.toLowerCase().includes(name)) {
            contactId = id;
            break;
          }
        }
      }
    }

    if (d.organizationName) {
      orgId = orgNameToId.get(d.organizationName.toLowerCase()) || null;
    }

    await db.insert(deals).values({
      id: dealId,
      title: d.title,
      value: Math.round(d.value * 100), // dollars to cents
      stage: (d.stage as any) || 'prospecting',
      contactId,
      organizationId: orgId,
      description: d.description || null,
      createdAt: now,
      updatedAt: now,
    });

    result.deals.push({ id: dealId, title: d.title, value: Math.round(d.value * 100) });
  }

  // 4. Interactions — resolve contact name, parse date
  for (const i of interactionsData) {
    const interactionId = uuid();
    let contactId: string | null = null;

    if (i.contactName) {
      contactId = contactNameToId.get(i.contactName.toLowerCase()) || null;
      if (!contactId) {
        for (const [name, id] of contactNameToId) {
          if (name.includes(i.contactName.toLowerCase()) || i.contactName.toLowerCase().includes(name)) {
            contactId = id;
            break;
          }
        }
      }
    }

    let occurredAt = now;
    if (i.occurredAt) {
      const parsed = Date.parse(i.occurredAt);
      if (!isNaN(parsed)) {
        occurredAt = Math.floor(parsed / 1000);
      }
    }

    await db.insert(interactions).values({
      id: interactionId,
      type: i.type as any,
      subject: i.subject,
      body: i.body || null,
      contactId,
      occurredAt,
      createdAt: now,
      updatedAt: now,
    });

    result.interactions.push({ id: interactionId, subject: i.subject });
  }

  return result;
}

export async function enrichOrganization(name: string): Promise<ExtractedOrganization> {
  // Search for the company using multiple queries to gather info
  const queries = [
    `${name} company official website`,
    `${name} company industry size phone`,
  ];

  const searchResults: string[] = [];

  for (const query of queries) {
    try {
      const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
        signal: AbortSignal.timeout(10000),
      });
      const html = await res.text();
      // Extract result snippets from DDG HTML
      const snippets: string[] = [];
      const resultRegex = /class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi;
      let match;
      while ((match = resultRegex.exec(html)) !== null) {
        const text = match[1]
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/\s+/g, ' ')
          .trim();
        if (text) snippets.push(text);
      }
      // Also extract result titles/URLs
      const titleRegex = /class="result__a"[^>]*>([\s\S]*?)<\/a>/gi;
      while ((match = titleRegex.exec(html)) !== null) {
        const text = match[1].replace(/<[^>]+>/g, '').trim();
        if (text) snippets.push(text);
      }
      if (snippets.length > 0) {
        searchResults.push(snippets.slice(0, 5).join('\n'));
      }
    } catch {
      // Skip failed searches
    }
  }

  // Also try fetching the company's likely website
  const domainGuesses = [
    `https://www.${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
    `https://${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
    `https://www.${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.io`,
  ];

  for (const domainUrl of domainGuesses) {
    try {
      const res = await fetch(domainUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
        signal: AbortSignal.timeout(8000),
        redirect: 'follow',
      });
      if (res.ok) {
        const html = await res.text();
        const text = html
          .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
          .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 3000); // Limit to first 3000 chars
        if (text.length > 100) {
          searchResults.push(`--- Website content from ${domainUrl} ---\n${text}`);
          break; // Found a working website, stop trying
        }
      }
    } catch {
      // Skip failed fetches
    }
  }

  const combinedContext = searchResults.join('\n\n');

  if (!combinedContext.trim()) {
    return { name, website: null, industry: null, size: null, phone: null };
  }

  const response = await getClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: `You are a company information extraction assistant. Given search results and/or website content for a company named "${name}", extract the company's details.

Return a JSON object with exactly this shape:
{ "name": string, "website": string|null, "industry": string|null, "size": "small"|"medium"|"large"|"enterprise"|null, "phone": string|null }

Rules:
- Only include information you are confident about from the provided content. Do not guess.
- website should be a full URL like "https://example.com"
- industry should be a short description like "Software", "Manufacturing", "Healthcare", etc.
- size is the company size category based on employee count: small (<50), medium (50-200), large (200-1000), enterprise (1000+)
- phone should include country code if available
- If information is not available, use null
- Return valid JSON only, no markdown fences.`,
    messages: [{ role: 'user', content: `Extract company information for "${name}" from these search results:\n\n${combinedContext}` }],
  });

  const responseText = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    const cleaned = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { name, website: null, industry: null, size: null, phone: null };
  }
}
