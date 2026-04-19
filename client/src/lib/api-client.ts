const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Contacts
  contacts: {
    list: (params?: Record<string, string>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; total: number; page: number; limit: number }>(`/contacts${query}`);
    },
    get: (id: string) => request<any>(`/contacts/${id}`),
    create: (data: any) => request<any>('/contacts', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<{ success: boolean }>(`/contacts/${id}`, { method: 'DELETE' }),
    addTags: (id: string, tagIds: string[]) => request<{ success: boolean }>(`/contacts/${id}/tags`, { method: 'POST', body: JSON.stringify({ tagIds }) }),
    removeTag: (id: string, tagId: string) => request<{ success: boolean }>(`/contacts/${id}/tags/${tagId}`, { method: 'DELETE' }),
  },
  // Organizations
  organizations: {
    list: (params?: Record<string, string>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; total: number }>(`/organizations${query}`);
    },
    get: (id: string) => request<any>(`/organizations/${id}`),
    create: (data: any) => request<any>('/organizations', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/organizations/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<{ success: boolean }>(`/organizations/${id}`, { method: 'DELETE' }),
  },
  // Deals
  deals: {
    list: (params?: Record<string, string>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; total: number }>(`/deals${query}`);
    },
    get: (id: string) => request<any>(`/deals/${id}`),
    create: (data: any) => request<any>('/deals', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/deals/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<{ success: boolean }>(`/deals/${id}`, { method: 'DELETE' }),
    changeStage: (id: string, stage: string) => request<any>(`/deals/${id}/stage`, { method: 'PATCH', body: JSON.stringify({ stage }) }),
    pipeline: () => request<any[]>('/deals/pipeline'),
    addTags: (id: string, tagIds: string[]) => request<{ success: boolean }>(`/deals/${id}/tags`, { method: 'POST', body: JSON.stringify({ tagIds }) }),
    removeTag: (id: string, tagId: string) => request<{ success: boolean }>(`/deals/${id}/tags/${tagId}`, { method: 'DELETE' }),
  },
  // Interactions
  interactions: {
    list: (params?: Record<string, string>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; total: number }>(`/interactions${query}`);
    },
    get: (id: string) => request<any>(`/interactions/${id}`),
    create: (data: any) => request<any>('/interactions', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/interactions/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<{ success: boolean }>(`/interactions/${id}`, { method: 'DELETE' }),
  },
  // Tags
  tags: {
    list: () => request<any[]>('/tags'),
    create: (data: any) => request<any>('/tags', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/tags/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<{ success: boolean }>(`/tags/${id}`, { method: 'DELETE' }),
  },
  // Activities
  activities: {
    list: (params?: Record<string, string>) => {
      const query = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ data: any[]; total: number }>(`/activities${query}`);
    },
  },
  // Dashboard
  dashboard: {
    metrics: () => request<any>('/dashboard/metrics'),
    pipeline: () => request<any[]>('/dashboard/pipeline'),
    recentActivities: (limit?: number) => request<any[]>(`/dashboard/recent-activities${limit ? `?limit=${limit}` : ''}`),
  },
  // Search
  search: {
    global: (q: string) => request<any>(`/search?q=${encodeURIComponent(q)}`),
  },
  // AI
  ai: {
    contactSummary: (contactId: string) => request<any>('/ai/contact-summary', { method: 'POST', body: JSON.stringify({ contactId }) }),
    dealAnalysis: (dealId: string) => request<any>('/ai/deal-analysis', { method: 'POST', body: JSON.stringify({ dealId }) }),
    nextActions: () => request<any>('/ai/next-actions', { method: 'POST' }),
    interactionInsights: (interactionId: string) => request<any>('/ai/interaction-insights', { method: 'POST', body: JSON.stringify({ interactionId }) }),
  },
  // Ingest
  ingest: {
    fromUrl: (url: string) => request<any>('/ingest/url', { method: 'POST', body: JSON.stringify({ url }) }),
    fromText: (text: string) => request<any>('/ingest/text', { method: 'POST', body: JSON.stringify({ text }) }),
    confirm: (data: any) => request<any>('/ingest/confirm', { method: 'POST', body: JSON.stringify(data) }),
    enrichOrganization: (name: string) => request<any>('/ingest/enrich-organization', { method: 'POST', body: JSON.stringify({ name }) }),
  },
  // Settings
  settings: {
    get: () => request<{ anthropicApiKey: string; hasApiKey: boolean }>('/settings'),
    setApiKey: (apiKey: string) => request<{ anthropicApiKey: string; hasApiKey: boolean }>('/settings/api-key', { method: 'POST', body: JSON.stringify({ apiKey }) }),
    testApiKey: () => request<{ success: boolean; error?: string }>('/settings/test-api-key', { method: 'POST' }),
  },
};
