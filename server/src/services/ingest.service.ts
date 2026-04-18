import Anthropic from '@anthropic-ai/sdk';
import { db } from '../db/connection.js';
import { contacts, organizations, deals, interactions } from '../db/schema/index.js';
import { eq, sql } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import * as xlsx from 'xlsx';
import * as mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import type {
  ExtractedData,
  ExtractedContact,
  ExtractedOrganization,
  ExtractedDeal,
  ExtractedInteraction,
  IngestConfirmResponse,
} from '@odm-crm/shared';

const client = new Anthropic();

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
  const response = await client.messages.create({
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

export async function extractFromImage(base64Data: string, mediaType: 'image/png' | 'image/jpeg'): Promise<{ extractionId: string; extractedData: ExtractedData }> {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: EXTRACTION_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: mediaType, data: base64Data },
        },
        {
          type: 'text',
          text: 'Extract any CRM-relevant data from this image (contacts, organizations, deals, interactions). Return structured JSON.',
        },
      ],
    }],
  });

  const responseText = response.content[0].type === 'text' ? response.content[0].text : '';
  const extractedData = parseClaudeResponse(responseText);
  const extractionId = uuid();
  pendingExtractions.set(extractionId, extractedData);
  return { extractionId, extractedData };
}

export async function extractFromFile(buffer: Buffer, mimeType: string, originalName: string): Promise<{ extractionId: string; extractedData: ExtractedData }> {
  // Handle images directly with vision
  if (mimeType === 'image/png' || mimeType === 'image/jpeg') {
    const mediaType = mimeType as 'image/png' | 'image/jpeg';
    return extractFromImage(buffer.toString('base64'), mediaType);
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

  const response = await client.messages.create({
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
