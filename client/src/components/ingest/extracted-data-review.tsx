import { useState } from 'react';
import { Trash2, Plus, Check, Loader2, Sparkles } from 'lucide-react';
import { api } from '@/lib/api-client';
import type {
  ExtractedData,
  ExtractedContact,
  ExtractedOrganization,
  ExtractedDeal,
  ExtractedInteraction,
} from '@odm-crm/shared';

interface ExtractedDataReviewProps {
  data: ExtractedData;
  extractionId: string;
  onConfirm: (data: {
    extractionId: string;
    contacts: ExtractedContact[];
    organizations: ExtractedOrganization[];
    deals: ExtractedDeal[];
    interactions: ExtractedInteraction[];
  }) => void;
  onCancel: () => void;
  saving?: boolean;
}

export function ExtractedDataReview({ data, extractionId, onConfirm, onCancel, saving }: ExtractedDataReviewProps) {
  const [contacts, setContacts] = useState<ExtractedContact[]>(data.contacts);
  const [organizations, setOrganizations] = useState<ExtractedOrganization[]>(data.organizations);
  const [deals, setDeals] = useState<ExtractedDeal[]>(data.deals);
  const [interactions, setInteractions] = useState<ExtractedInteraction[]>(data.interactions);
  const [enrichingIdx, setEnrichingIdx] = useState<number | null>(null);

  const totalEntities = contacts.length + organizations.length + deals.length + interactions.length;

  const handleConfirm = () => {
    onConfirm({ extractionId, contacts, organizations, deals, interactions });
  };

  // Contact helpers
  const updateContact = (idx: number, field: keyof ExtractedContact, value: string | null) => {
    setContacts(prev => prev.map((c, i) => i === idx ? { ...c, [field]: value } : c));
  };
  const removeContact = (idx: number) => setContacts(prev => prev.filter((_, i) => i !== idx));
  const addContact = () => setContacts(prev => [...prev, { firstName: '', lastName: '', email: null, phone: null, title: null, organization: null, notes: null }]);

  // Organization helpers
  const updateOrg = (idx: number, field: keyof ExtractedOrganization, value: string | null) => {
    setOrganizations(prev => prev.map((o, i) => i === idx ? { ...o, [field]: value } : o));
  };
  const removeOrg = (idx: number) => setOrganizations(prev => prev.filter((_, i) => i !== idx));
  const addOrg = () => setOrganizations(prev => [...prev, { name: '', website: null, industry: null, size: null, phone: null }]);

  // Deal helpers
  const updateDeal = (idx: number, field: keyof ExtractedDeal, value: string | number | null) => {
    setDeals(prev => prev.map((d, i) => i === idx ? { ...d, [field]: value } : d));
  };
  const removeDeal = (idx: number) => setDeals(prev => prev.filter((_, i) => i !== idx));
  const addDeal = () => setDeals(prev => [...prev, { title: '', value: 0, stage: null, contactName: null, organizationName: null, description: null }]);

  // Interaction helpers
  const updateInteraction = (idx: number, field: keyof ExtractedInteraction, value: string | null) => {
    setInteractions(prev => prev.map((int, i) => i === idx ? { ...int, [field]: value } : int));
  };
  const removeInteraction = (idx: number) => setInteractions(prev => prev.filter((_, i) => i !== idx));
  const addInteraction = () => setInteractions(prev => [...prev, { type: 'note', subject: '', body: null, contactName: null, occurredAt: null }]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Review Extracted Data</h3>
          <p className="text-sm text-muted-foreground mt-1">{data.rawSummary}</p>
        </div>
        <span className="text-xs bg-muted px-2 py-1 rounded-full text-muted-foreground">
          {totalEntities} entities found
        </span>
      </div>

      {/* Organizations */}
      {organizations.length > 0 && (
        <Section title="Organizations" count={organizations.length} onAdd={addOrg}>
          {organizations.map((org, idx) => (
            <EntityCard key={idx} onRemove={() => removeOrg(idx)}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-muted-foreground">Organization</span>
                <button
                  onClick={async () => {
                    if (!org.name.trim() || enrichingIdx !== null) return;
                    setEnrichingIdx(idx);
                    try {
                      const enriched = await api.ingest.enrichOrganization(org.name);
                      setOrganizations(prev => prev.map((o, i) => i === idx ? {
                        ...o,
                        website: enriched.website || o.website,
                        industry: enriched.industry || o.industry,
                        size: enriched.size || o.size,
                        phone: enriched.phone || o.phone,
                      } : o));
                    } catch {
                      // Enrichment failed silently
                    } finally {
                      setEnrichingIdx(null);
                    }
                  }}
                  disabled={!org.name.trim() || enrichingIdx !== null}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-primary/30 text-primary hover:bg-primary/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {enrichingIdx === idx ? (
                    <><Loader2 className="h-3 w-3 animate-spin" /> Searching...</>
                  ) : (
                    <><Sparkles className="h-3 w-3" /> Enrich</>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FieldInput label="Name" value={org.name} onChange={v => updateOrg(idx, 'name', v)} required />
                <FieldInput label="Website" value={org.website || ''} onChange={v => updateOrg(idx, 'website', v || null)} />
                <FieldInput label="Industry" value={org.industry || ''} onChange={v => updateOrg(idx, 'industry', v || null)} />
                <FieldInput label="Size" value={org.size || ''} onChange={v => updateOrg(idx, 'size', v || null)} placeholder="small / medium / large / enterprise" />
                <FieldInput label="Phone" value={org.phone || ''} onChange={v => updateOrg(idx, 'phone', v || null)} />
              </div>
            </EntityCard>
          ))}
        </Section>
      )}

      {/* Contacts */}
      {contacts.length > 0 && (
        <Section title="Contacts" count={contacts.length} onAdd={addContact}>
          {contacts.map((contact, idx) => (
            <EntityCard key={idx} onRemove={() => removeContact(idx)}>
              <div className="grid grid-cols-2 gap-3">
                <FieldInput label="First Name" value={contact.firstName} onChange={v => updateContact(idx, 'firstName', v)} required />
                <FieldInput label="Last Name" value={contact.lastName} onChange={v => updateContact(idx, 'lastName', v)} required />
                <FieldInput label="Email" value={contact.email || ''} onChange={v => updateContact(idx, 'email', v || null)} />
                <FieldInput label="Phone" value={contact.phone || ''} onChange={v => updateContact(idx, 'phone', v || null)} />
                <FieldInput label="Title" value={contact.title || ''} onChange={v => updateContact(idx, 'title', v || null)} />
                <FieldInput label="Organization" value={contact.organization || ''} onChange={v => updateContact(idx, 'organization', v || null)} />
              </div>
              {contact.notes && (
                <div className="mt-2">
                  <FieldInput label="Notes" value={contact.notes} onChange={v => updateContact(idx, 'notes', v || null)} />
                </div>
              )}
            </EntityCard>
          ))}
        </Section>
      )}

      {/* Deals */}
      {deals.length > 0 && (
        <Section title="Deals" count={deals.length} onAdd={addDeal}>
          {deals.map((deal, idx) => (
            <EntityCard key={idx} onRemove={() => removeDeal(idx)}>
              <div className="grid grid-cols-2 gap-3">
                <FieldInput label="Title" value={deal.title} onChange={v => updateDeal(idx, 'title', v)} required />
                <FieldInput label="Value ($)" value={String(deal.value)} onChange={v => updateDeal(idx, 'value', Number(v) || 0)} type="number" />
                <FieldInput label="Stage" value={deal.stage || ''} onChange={v => updateDeal(idx, 'stage', v || null)} />
                <FieldInput label="Contact" value={deal.contactName || ''} onChange={v => updateDeal(idx, 'contactName', v || null)} />
                <FieldInput label="Organization" value={deal.organizationName || ''} onChange={v => updateDeal(idx, 'organizationName', v || null)} />
              </div>
              {deal.description && (
                <div className="mt-2">
                  <FieldInput label="Description" value={deal.description} onChange={v => updateDeal(idx, 'description', v || null)} />
                </div>
              )}
            </EntityCard>
          ))}
        </Section>
      )}

      {/* Interactions */}
      {interactions.length > 0 && (
        <Section title="Interactions" count={interactions.length} onAdd={addInteraction}>
          {interactions.map((int, idx) => (
            <EntityCard key={idx} onRemove={() => removeInteraction(idx)}>
              <div className="grid grid-cols-2 gap-3">
                <FieldInput label="Type" value={int.type} onChange={v => updateInteraction(idx, 'type', v || null)} />
                <FieldInput label="Subject" value={int.subject} onChange={v => updateInteraction(idx, 'subject', v)} required />
                <FieldInput label="Contact" value={int.contactName || ''} onChange={v => updateInteraction(idx, 'contactName', v || null)} />
                <FieldInput label="Date" value={int.occurredAt || ''} onChange={v => updateInteraction(idx, 'occurredAt', v || null)} placeholder="YYYY-MM-DD" />
              </div>
              {int.body && (
                <div className="mt-2">
                  <FieldInput label="Body" value={int.body} onChange={v => updateInteraction(idx, 'body', v || null)} />
                </div>
              )}
            </EntityCard>
          ))}
        </Section>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-border">
        <button onClick={onCancel} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground" disabled={saving}>
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={totalEntities === 0 || saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Importing...
            </>
          ) : (
            <>
              <Check className="h-4 w-4" />
              Confirm & Import ({totalEntities})
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// Helper components

function Section({ title, count, onAdd, children }: { title: string; count: number; onAdd: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          {title}
          <span className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{count}</span>
        </h4>
        <button onClick={onAdd} className="flex items-center gap-1 text-xs text-primary hover:underline">
          <Plus className="h-3 w-3" /> Add
        </button>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function EntityCard({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="relative rounded-lg border border-border bg-card p-4">
      <button
        onClick={onRemove}
        className="absolute top-2 right-2 p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
      {children}
    </div>
  );
}

function FieldInput({ label, value, onChange, required, type = 'text', placeholder }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1">
        {label}{required && ' *'}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
      />
    </div>
  );
}
