import { z } from 'zod';
import { INTERACTION_TYPES } from '../constants';

export const interactionCreateSchema = z.object({
  type: z.enum(INTERACTION_TYPES),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().nullable().optional(),
  contactId: z.string().nullable().optional(),
  organizationId: z.string().nullable().optional(),
  dealId: z.string().nullable().optional(),
  direction: z.enum(['inbound', 'outbound', 'n/a']).optional(),
  duration: z.number().int().min(0).nullable().optional(),
  occurredAt: z.number().optional(),
});

export const interactionUpdateSchema = interactionCreateSchema.partial();

export const interactionListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  contactId: z.string().optional(),
  organizationId: z.string().optional(),
  dealId: z.string().optional(),
  type: z.enum(INTERACTION_TYPES).optional(),
});
