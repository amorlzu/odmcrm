import { z } from 'zod';
import { DEAL_STAGES } from '../constants';
import { INTERACTION_TYPES } from '../constants';

const extractedContactSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  title: z.string().nullable(),
  organization: z.string().nullable(),
  notes: z.string().nullable(),
});

const extractedOrganizationSchema = z.object({
  name: z.string().min(1),
  website: z.string().nullable(),
  industry: z.string().nullable(),
  size: z.enum(['small', 'medium', 'large', 'enterprise']).nullable(),
  phone: z.string().nullable(),
});

const extractedDealSchema = z.object({
  title: z.string().min(1),
  value: z.number().min(0),
  stage: z.enum(DEAL_STAGES).nullable(),
  contactName: z.string().nullable(),
  organizationName: z.string().nullable(),
  description: z.string().nullable(),
});

const extractedInteractionSchema = z.object({
  type: z.enum(INTERACTION_TYPES),
  subject: z.string().min(1),
  body: z.string().nullable(),
  contactName: z.string().nullable(),
  occurredAt: z.string().nullable(),
});

export const ingestTextSchema = z.object({
  text: z.string().min(1),
});

export const ingestUrlSchema = z.object({
  url: z.string().url(),
});

export const ingestConfirmSchema = z.object({
  extractionId: z.string().min(1),
  contacts: z.array(extractedContactSchema),
  organizations: z.array(extractedOrganizationSchema),
  deals: z.array(extractedDealSchema),
  interactions: z.array(extractedInteractionSchema),
});
