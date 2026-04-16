import type { DealStage } from '../constants';

export interface Deal {
  id: string;
  title: string;
  value: number;
  currency: string;
  stage: DealStage;
  probability: number;
  contactId: string | null;
  organizationId: string | null;
  assignedTo: string | null;
  description: string | null;
  expectedCloseDate: number | null;
  actualCloseDate: number | null;
  lostReason: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface DealWithDetails extends Deal {
  contact?: { id: string; firstName: string; lastName: string } | null;
  organization?: { id: string; name: string } | null;
  tags: { id: string; name: string; color: string | null }[];
  interactionCount: number;
}

export interface DealCreate {
  title: string;
  value?: number;
  currency?: string;
  stage?: DealStage;
  probability?: number;
  contactId?: string | null;
  organizationId?: string | null;
  assignedTo?: string | null;
  description?: string | null;
  expectedCloseDate?: number | null;
}

export interface DealUpdate {
  title?: string;
  value?: number;
  currency?: string;
  stage?: DealStage;
  probability?: number;
  contactId?: string | null;
  organizationId?: string | null;
  assignedTo?: string | null;
  description?: string | null;
  expectedCloseDate?: number | null;
  actualCloseDate?: number | null;
  lostReason?: string | null;
}
