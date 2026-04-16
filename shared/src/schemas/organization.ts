import { z } from 'zod';

export const organizationCreateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  website: z.string().url().nullable().optional(),
  industry: z.string().nullable().optional(),
  size: z.enum(['small', 'medium', 'large', 'enterprise']).nullable().optional(),
  revenue: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  zip: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const organizationUpdateSchema = organizationCreateSchema.partial();

export const organizationListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  industry: z.string().optional(),
  size: z.enum(['small', 'medium', 'large', 'enterprise']).optional(),
});
