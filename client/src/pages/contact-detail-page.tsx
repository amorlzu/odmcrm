import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { ArrowLeft, Mail, Phone, Globe, MapPin, Building2, Sparkles, Plus, Trash2 } from 'lucide-react';

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [contact, setContact] = useState<any>(null);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'interactions' | 'deals' | 'ai'>('details');
  const [showInteractionForm, setShowInteractionForm] = useState(false);
  const [interactionForm, setInteractionForm] = useState({ type: 'note', subject: '', body: '', direction: 'n/a' });

  useEffect(() => {
    if (!id) return;
    api.contacts.get(id).then(setContact);
    api.interactions.list({ contactId: id }).then((r) => setInteractions(r.data));
    api.deals.list({ contactId: id }).then((r) => setDeals(r.data));
  }, [id]);

  const handleLoadSummary = async () => {
    if (!id) return;
    setLoadingAI(true);
    setActiveTab('ai');
    try {
      const summary = await api.ai.contactSummary(id);
      setAiSummary(summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleAddInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    const interaction = await api.interactions.create({ ...interactionForm, contactId: id });
    setShowInteractionForm(false);
    setInteractionForm({ type: 'note', subject: '', body: '', direction: 'n/a' });
    api.interactions.list({ contactId: id }).then((r) => setInteractions(r.data));
  };

  const handleDelete = async () => {
    if (!id || !confirm('Are you sure?')) return;
    await api.contacts.delete(id);
    navigate('/contacts');
  };

  if (!contact) return <div className="text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/contacts')} className="p-1.5 hover:bg-accent rounded-md">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold tracking-tight">{contact.firstName} {contact.lastName}</h2>
          {contact.title && <p className="text-sm text-muted-foreground">{contact.title}</p>}
        </div>
        <button onClick={handleLoadSummary} disabled={loadingAI} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90 disabled:opacity-50">
          <Sparkles className="h-4 w-4" /> {loadingAI ? 'Analyzing...' : 'AI Summary'}
        </button>
        <button onClick={handleDelete} className="flex items-center gap-1.5 px-3 py-1.5 text-destructive border border-destructive rounded-md text-sm hover:bg-destructive/10">
          <Trash2 className="h-4 w-4" /> Delete
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {(['details', 'interactions', 'deals', 'ai'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-3">
            {contact.email && <div className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-muted-foreground" /><a href={`mailto:${contact.email}`} className="text-primary hover:underline">{contact.email}</a></div>}
            {contact.phone && <div className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" />{contact.phone}</div>}
            {contact.website && <div className="flex items-center gap-2 text-sm"><Globe className="h-4 w-4 text-muted-foreground" /><a href={contact.website} target="_blank" className="text-primary hover:underline">{contact.website}</a></div>}
            {(contact.city || contact.state || contact.country) && (
              <div className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-muted-foreground" />{[contact.address, contact.city, contact.state, contact.country].filter(Boolean).join(', ')}</div>
            )}
            <div className="text-sm"><span className="text-muted-foreground">Status:</span> <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              contact.status === 'customer' ? 'bg-green-100 text-green-800' :
              contact.status === 'lead' ? 'bg-blue-100 text-blue-800' :
              'bg-gray-100 text-gray-800'
            }`}>{contact.status}</span></div>
            <div className="text-sm text-muted-foreground">Created: {formatDate(contact.createdAt)}</div>
          </div>
          {contact.notes && (
            <div>
              <h4 className="font-medium text-sm mb-1">Notes</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{contact.notes}</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'interactions' && (
        <div className="space-y-3">
          <button onClick={() => setShowInteractionForm(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm">
            <Plus className="h-4 w-4" /> Log Interaction
          </button>
          {showInteractionForm && (
            <form onSubmit={handleAddInteraction} className="border border-border rounded-lg p-4 bg-card space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <select value={interactionForm.type} onChange={(e) => setInteractionForm({ ...interactionForm, type: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm bg-background">
                  <option value="email">Email</option>
                  <option value="call">Call</option>
                  <option value="meeting">Meeting</option>
                  <option value="note">Note</option>
                  <option value="task">Task</option>
                </select>
                <input placeholder="Subject *" value={interactionForm.subject} onChange={(e) => setInteractionForm({ ...interactionForm, subject: e.target.value })} required className="col-span-2 px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <textarea placeholder="Notes..." value={interactionForm.body} onChange={(e) => setInteractionForm({ ...interactionForm, body: e.target.value })} className="w-full px-3 py-1.5 border border-border rounded-md text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm">Save</button>
                <button type="button" onClick={() => setShowInteractionForm(false)} className="px-4 py-1.5 border border-border rounded-md text-sm">Cancel</button>
              </div>
            </form>
          )}
          {interactions.map((i) => (
            <div key={i.id} className="border border-border rounded-lg p-3 bg-card">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs px-2 py-0.5 rounded-full bg-accent font-medium">{i.type}</span>
                <span className="text-sm font-medium">{i.subject}</span>
                <span className="text-xs text-muted-foreground ml-auto">{formatDateTime(i.occurredAt)}</span>
              </div>
              {i.body && <p className="text-sm text-muted-foreground whitespace-pre-wrap">{i.body}</p>}
            </div>
          ))}
          {interactions.length === 0 && <p className="text-sm text-muted-foreground">No interactions logged</p>}
        </div>
      )}

      {activeTab === 'deals' && (
        <div className="space-y-2">
          {deals.map((d) => (
            <div key={d.id} onClick={() => navigate(`/deals/${d.id}`)} className="border border-border rounded-lg p-3 bg-card hover:bg-accent cursor-pointer flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{d.title}</p>
                <p className="text-xs text-muted-foreground">{d.stage}</p>
              </div>
              <span className="text-sm font-semibold">{formatCurrency(d.value)}</span>
            </div>
          ))}
          {deals.length === 0 && <p className="text-sm text-muted-foreground">No deals</p>}
        </div>
      )}

      {activeTab === 'ai' && (
        <div>
          {loadingAI && <p className="text-sm text-muted-foreground">Generating AI summary...</p>}
          {aiSummary && (
            <div className="space-y-4">
              <div className="border border-border rounded-lg p-4 bg-card">
                <h4 className="font-semibold mb-2">Summary</h4>
                <p className="text-sm">{aiSummary.summary}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-border rounded-lg p-4 bg-card">
                  <h4 className="font-semibold mb-2">Key Facts</h4>
                  <ul className="space-y-1 text-sm">
                    {aiSummary.keyFacts?.map((f: string, i: number) => <li key={i}>- {f}</li>)}
                  </ul>
                </div>
                <div className="border border-border rounded-lg p-4 bg-card">
                  <h4 className="font-semibold mb-2">Suggested Actions</h4>
                  <ul className="space-y-1 text-sm">
                    {aiSummary.suggestedActions?.map((a: string, i: number) => <li key={i}>- {a}</li>)}
                  </ul>
                </div>
              </div>
              <div className="flex gap-4">
                <span className={`text-sm px-3 py-1 rounded-full ${
                  aiSummary.engagementLevel === 'high' ? 'bg-green-100 text-green-800' :
                  aiSummary.engagementLevel === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>Engagement: {aiSummary.engagementLevel}</span>
                <span className="text-sm px-3 py-1 rounded-full bg-accent">Sentiment: {aiSummary.sentiment}</span>
              </div>
            </div>
          )}
          {!loadingAI && !aiSummary && <p className="text-sm text-muted-foreground">Click "AI Summary" to generate insights</p>}
        </div>
      )}
    </div>
  );
}
