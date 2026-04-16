import type { InteractionType } from '../constants';

export type InteractionDirection = 'inbound' | 'outbound' | 'n/a';

export interface Interaction {
  id: string;
  type: InteractionType;
  subject: string;
  body: string | null;
  contactId: string | null;
  organizationId: string | null;
  dealId: string | null;
  direction: InteractionDirection;
  duration: number | null;
  occurredAt: number;
  createdAt: number;
  updatedAt: number;
}

export interface InteractionCreate {
  type: InteractionType;
  subject: string;
  body?: string | null;
  contactId?: string | null;
  organizationId?: string | null;
  dealId?: string | null;
  direction?: InteractionDirection;
  duration?: number | null;
  occurredAt?: number;
}

export interface InteractionUpdate {
  type?: InteractionType;
  subject?: string;
  body?: string | null;
  direction?: InteractionDirection;
  duration?: number | null;
  occurredAt?: number;
}
