export type ActivityType =
  | 'contact_created'
  | 'contact_updated'
  | 'contact_deleted'
  | 'deal_created'
  | 'deal_stage_changed'
  | 'deal_updated'
  | 'interaction_added'
  | 'organization_created'
  | 'organization_updated';

export interface Activity {
  id: string;
  type: ActivityType;
  description: string;
  entityType: 'contact' | 'organization' | 'deal' | 'interaction';
  entityId: string;
  metadata: string | null;
  createdAt: number;
}
