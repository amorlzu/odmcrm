import { z } from 'zod';

export const tagCreateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
});

export const tagUpdateSchema = tagCreateSchema.partial();
