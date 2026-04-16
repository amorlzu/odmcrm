import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api-client';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { ArrowLeft, Sparkles, Trash2 } from 'lucide-react';

const STAGES = ['prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'] as const;

export function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deal, setDeal] = useState<any>(null);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'interactions' | 'ai'>('details');

  useEffect(() => {
    if (!id) return;
    api.deals.get(id).then(setDeal);
    api.interactions.list({ dealId: id }).then((r) => setInteractions(r.data));
  }, [id]);

  const handleStageChange = async (stage: string) => {
    if (!id) return;
    const updated = await api.deals.changeStage(id, stage);
    setDeal(updated);
  };

  const handleAnalysis = async () => {
    if (!id) return;
    setLoadingAI(true);
    setActiveTab('ai');
    try {
      const analysis = await api.ai.dealAnalysis(id);
      setAiAnalysis(analysis);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !confirm('Delete this deal?')) return;
    await api.deals.delete(id);
    navigate('/deals');
  };

  if (!deal) return <div className="text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/deals')} className="p-1.5 hover:bg-accent rounded-md"><ArrowLeft className="h-4 w-4" /></button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold tracking-tight">{deal.title}</h2>
          <p className="text-lg font-semibold text-primary">{formatCurrency(deal.value)}</p>
        </div>
        <select value={deal.stage} onChange={(e) => handleStageChange(e.target.value)} className="px-3 py-1.5 border border-border rounded-md text-sm bg-background capitalize">
          {STAGES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <button onClick={handleAnalysis} disabled={loadingAI} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:bg-primary/90 disabled:opacity-50">
          <Sparkles className="h-4 w-4" /> {loadingAI ? 'Analyzing...' : 'AI Analysis'}
        </button>
        <button onClick={handleDelete} className="flex items-center gap-1.5 px-3 py-1.5 text-destructive border border-destructive rounded-md text-sm hover:bg-destructive/10">
          <Trash2 className="h-4 w-4" /> Delete
        </button>
      </div>

      <div className="flex gap-1 border-b border-border">
        {(['details', 'interactions', 'ai'] as const).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2 text-sm">
            <div><span className="text-muted-foreground">Probability:</span> {deal.probability}%</div>
            <div><span className="text-muted-foreground">Stage:</span> <span className="capitalize">{deal.stage?.replace('_', ' ')}</span></div>
            {deal.expectedCloseDate && <div><span className="text-muted-foreground">Expected Close:</span> {formatDate(deal.expectedCloseDate)}</div>}
            <div><span className="text-muted-foreground">Created:</span> {formatDate(deal.createdAt)}</div>
          </div>
          {deal.description && (
            <div>
              <h4 className="font-medium mb-1">Description</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{deal.description}</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'interactions' && (
        <div className="space-y-2">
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
          {interactions.length === 0 && <p className="text-sm text-muted-foreground">No interactions</p>}
        </div>
      )}

      {activeTab === 'ai' && (
        <div>
          {loadingAI && <p className="text-sm text-muted-foreground">Analyzing deal...</p>}
          {aiAnalysis && (
            <div className="space-y-4">
              <div className="border border-border rounded-lg p-4 bg-card">
                <h4 className="font-semibold mb-2">Analysis</h4>
                <p className="text-sm">{aiAnalysis.analysis}</p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="border border-border rounded-lg p-4 bg-card">
                  <h4 className="font-semibold mb-2">Win Probability</h4>
                  <p className="text-2xl font-bold">{aiAnalysis.winProbability}%</p>
                </div>
                <div className="border border-border rounded-lg p-4 bg-card">
                  <h4 className="font-semibold mb-2">Risks</h4>
                  <ul className="space-y-1 text-sm">{aiAnalysis.risks?.map((r: string, i: number) => <li key={i}>- {r}</li>)}</ul>
                </div>
                <div className="border border-border rounded-lg p-4 bg-card">
                  <h4 className="font-semibold mb-2">Suggestions</h4>
                  <ul className="space-y-1 text-sm">{aiAnalysis.suggestions?.map((s: string, i: number) => <li key={i}>- {s}</li>)}</ul>
                </div>
              </div>
            </div>
          )}
          {!loadingAI && !aiAnalysis && <p className="text-sm text-muted-foreground">Click "AI Analysis" for deal insights</p>}
        </div>
      )}
    </div>
  );
}
