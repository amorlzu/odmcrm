import type { DealStage } from '../constants';

export interface DashboardMetrics {
  totalContacts: number;
  activeDeals: number;
  pipelineValue: number;
  wonDealsCount: number;
  wonDealsValue: number;
  totalInteractions: number;
}

export interface PipelineStage {
  stage: DealStage;
  count: number;
  totalValue: number;
}

export interface SearchResult {
  contacts: { id: string; firstName: string; lastName: string; email: string | null; organization?: string | null }[];
  organizations: { id: string; name: string; industry: string | null }[];
  deals: { id: string; title: string; stage: DealStage; value: number }[];
}
