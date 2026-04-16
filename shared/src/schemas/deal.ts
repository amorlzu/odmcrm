import { z } from 'zod';
import { DEAL_STAGES } from '../constants';

export const dealCreateSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  value: z.number().int().min(0).optional(),
  currency: z.string().length(3).optional(),
  stage: z.enum(DEAL_STAGES).optional(),
  probability: z.number().int().min(0).max(100).optional(),
  contactId: z.string().nullable().optional(),
  organizationId: z.string().nullable().optional(),
  assignedTo: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  expectedCloseDate: z.number().nullable().optional(),
});

export const dealUpdateSchema = dealCreateSchema.partial().extend({
  actualCloseDate: z.number().nullable().optional(),
  lostReason: z.string().nullable().optional(),
});

export const dealStageChangeSchema = z.object({
  stage: z.enum(DEAL_STAGES),
});

export const dealListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  stage: z.enum(DEAL_STAGES).optional(),
  contactId: z.string().optional(),
  organizationId: z.string().optional(),
  sort: z.enum(['title', 'value', 'stage', 'createdAt', 'updatedAt', 'expectedCloseDate']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
