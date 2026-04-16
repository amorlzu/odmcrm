export type OrgSize = 'small' | 'medium' | 'large' | 'enterprise';

export interface Organization {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  size: OrgSize | null;
  revenue: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface OrganizationWithDetails extends Organization {
  contactCount: number;
  dealCount: number;
}

export interface OrganizationCreate {
  name: string;
  website?: string | null;
  industry?: string | null;
  size?: OrgSize | null;
  revenue?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
  notes?: string | null;
}

export interface OrganizationUpdate {
  name?: string;
  website?: string | null;
  industry?: string | null;
  size?: OrgSize | null;
  revenue?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
  notes?: string | null;
}
