import { z } from 'zod';
import { CONTACT_STATUSES } from '../constants';

export const contactCreateSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  mobile: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  organizationId: z.string().nullable().optional(),
  website: z.string().url().nullable().optional(),
  linkedinUrl: z.string().url().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  zip: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
  status: z.enum(CONTACT_STATUSES).optional(),
});

export const contactUpdateSchema = contactCreateSchema.partial();

export const contactListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: z.enum(CONTACT_STATUSES).optional(),
  organizationId: z.string().optional(),
  tagId: z.string().optional(),
  sort: z.enum(['firstName', 'lastName', 'email', 'createdAt', 'updatedAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
