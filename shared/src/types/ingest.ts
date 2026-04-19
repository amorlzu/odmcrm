export interface ExtractedContact {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  title: string | null;
  organization: string | null;
  notes: string | null;
}

export interface ExtractedOrganization {
  name: string;
  website: string | null;
  industry: string | null;
  size: string | null;
  phone: string | null;
}

export interface ExtractedDeal {
  title: string;
  value: number;
  stage: string | null;
  contactName: string | null;
  organizationName: string | null;
  description: string | null;
}

export interface ExtractedInteraction {
  type: string;
  subject: string;
  body: string | null;
  contactName: string | null;
  occurredAt: string | null;
}

export interface ExtractedData {
  contacts: ExtractedContact[];
  organizations: ExtractedOrganization[];
  deals: ExtractedDeal[];
  interactions: ExtractedInteraction[];
  rawSummary: string;
}

export interface IngestResponse {
  extractionId: string;
  extractedData: ExtractedData;
  debug?: {
    imageType?: string;
    originalSize?: string;
    resizedTo?: string;
    visionDescription?: string;
  };
}

export interface IngestConfirmRequest {
  extractionId: string;
  contacts: ExtractedContact[];
  organizations: ExtractedOrganization[];
  deals: ExtractedDeal[];
  interactions: ExtractedInteraction[];
}

export interface IngestConfirmResponse {
  contacts: { id: string; firstName: string; lastName: string }[];
  organizations: { id: string; name: string }[];
  deals: { id: string; title: string; value: number }[];
  interactions: { id: string; subject: string }[];
}
