import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api-client';
import { formatCurrency } from '@/lib/utils';
import { Plus, List, Columns3 } from 'lucide-react';

const STAGES = ['prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] as const;

const stageColors: Record<string, string> = {
  prospecting: 'border-t-blue-500',
  qualification: 'border-t-yellow-500',
  proposal: 'border-t-purple-500',
  negotiation: 'border-t-orange-500',
  closed_won: 'border-t-green-500',
  closed_lost: 'border-t-red-500',
};

export function DealsPage() {
  const [deals, setDeals] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [view, setView] = useState<'board' | 'list'>('board');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', value: '', contactId: '', stage: 'prospecting' as any, description: '' });
  const navigate = useNavigate();

  useEffect(() => {
    api.deals.list({ limit: '100' }).then((r) => setDeals(r.data));
    api.contacts.list({ limit: '100' }).then((r) => setContacts(r.data));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.deals.create({
      title: form.title,
      value: Math.round(Number(form.value) * 100),
      contactId: form.contactId || null,
      stage: form.stage,
      description: form.description || null,
    });
    setShowForm(false);
    setForm({ title: '', value: '', contactId: '', stage: 'prospecting', description: '' });
    api.deals.list({ limit: '100' }).then((r) => setDeals(r.data));
  };

  const handleStageChange = async (dealId: string, newStage: string) => {
    await api.deals.changeStage(dealId, newStage);
    api.deals.list({ limit: '100' }).then((r) => setDeals(r.data));
  };

  const dealsByStage = STAGES.reduce((acc, stage) => {
    acc[stage] = deals.filter((d) => d.stage === stage);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Deals</h2>
        <div className="flex items-center gap-2">
          <div className="flex border border-border rounded-md overflow-hidden">
            <button onClick={() => setView('board')} className={`p-1.5 ${view === 'board' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}><Columns3 className="h-4 w-4" /></button>
            <button onClick={() => setView('list')} className={`p-1.5 ${view === 'list' ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'}`}><List className="h-4 w-4" /></button>
          </div>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
            <Plus className="h-4 w-4" /> Add Deal
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="border border-border rounded-lg p-4 bg-card space-y-3">
          <h3 className="font-semibold">New Deal</h3>
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input type="number" step="0.01" placeholder="Value ($)" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm bg-background">
              <option value="">No Contact</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
            </select>
          </div>
          <textarea placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-1.5 border border-border rounded-md text-sm h-16 resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-1.5 border border-border rounded-md text-sm">Cancel</button>
          </div>
        </form>
      )}

      {view === 'board' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((stage) => (
            <div key={stage} className="w-64 shrink-0">
              <div className={`border border-border rounded-lg ${stageColors[stage]} border-t-2`}>
                <div className="px-3 py-2 border-b border-border bg-muted/50">
                  <h3 className="text-sm font-semibold capitalize">{stage.replace('_', ' ')}</h3>
                  <p className="text-xs text-muted-foreground">{dealsByStage[stage].length} deals · {formatCurrency(dealsByStage[stage].reduce((s, d) => s + d.value, 0))}</p>
                </div>
                <div className="p-2 space-y-2 min-h-[200px]">
                  {dealsByStage[stage].map((deal) => (
                    <div
                      key={deal.id}
                      onClick={() => navigate(`/deals/${deal.id}`)}
                      className="border border-border rounded-md p-2.5 bg-card hover:shadow-sm cursor-pointer"
                    >
                      <p className="text-sm font-medium">{deal.title}</p>
                      <p className="text-sm text-muted-foreground">{formatCurrency(deal.value)}</p>
                    </div>
                  ))}
                </div>
                {/* Quick stage move */}
                <div className="px-2 pb-2">
                  <select
                    className="w-full text-xs px-2 py-1 border border-border rounded bg-background"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        // Move the first deal in the previous stage for convenience
                      }
                    }}
                  >
                    <option value="" disabled>Move deal here...</option>
                    {deals.filter((d) => d.stage !== stage).map((d) => (
                      <option key={d.id} value={d.id} onClick={() => handleStageChange(d.id, stage)}>{d.title}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Title</th>
                <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Value</th>
                <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Stage</th>
                <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Probability</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((d) => (
                <tr key={d.id} className="border-t border-border hover:bg-accent cursor-pointer" onClick={() => navigate(`/deals/${d.id}`)}>
                  <td className="px-4 py-2.5 text-sm font-medium">{d.title}</td>
                  <td className="px-4 py-2.5 text-sm">{formatCurrency(d.value)}</td>
                  <td className="px-4 py-2.5"><span className="text-xs px-2 py-0.5 rounded-full bg-accent font-medium capitalize">{d.stage.replace('_', ' ')}</span></td>
                  <td className="px-4 py-2.5 text-sm text-muted-foreground">{d.probability}%</td>
                </tr>
              ))}
              {deals.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">No deals yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
