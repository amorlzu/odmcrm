import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { formatCurrency, formatRelativeTime } from '@/lib/utils';
import { Users, Handshake, DollarSign, Trophy, MessageSquare } from 'lucide-react';
import type { DEAL_STAGE_LABELS } from '@odm-crm/shared';

const stageLabels: Record<string, string> = {
  prospecting: 'Prospecting',
  qualification: 'Qualification',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
};

const stageColors: Record<string, string> = {
  prospecting: 'bg-blue-100 text-blue-800',
  qualification: 'bg-yellow-100 text-yellow-800',
  proposal: 'bg-purple-100 text-purple-800',
  negotiation: 'bg-orange-100 text-orange-800',
  closed_won: 'bg-green-100 text-green-800',
  closed_lost: 'bg-red-100 text-red-800',
};

export function DashboardPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [pipeline, setPipeline] = useState<any[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    api.dashboard.metrics().then(setMetrics);
    api.dashboard.pipeline().then(setPipeline);
    api.dashboard.recentActivities(10).then(setRecentActivities);
  }, []);

  const handleLoadAIInsights = async () => {
    setLoadingAI(true);
    try {
      const insights = await api.ai.nextActions();
      setAiInsights(insights);
    } catch (err) {
      console.error('AI insights failed:', err);
    } finally {
      setLoadingAI(false);
    }
  };

  if (!metrics) return <div className="text-muted-foreground">Loading...</div>;

  const metricCards = [
    { label: 'Total Contacts', value: metrics.totalContacts, icon: Users, color: 'text-blue-600' },
    { label: 'Active Deals', value: metrics.activeDeals, icon: Handshake, color: 'text-purple-600' },
    { label: 'Pipeline Value', value: formatCurrency(metrics.pipelineValue), icon: DollarSign, color: 'text-green-600' },
    { label: 'Won Deals', value: `${metrics.wonDealsCount} (${formatCurrency(metrics.wonDealsValue)})`, icon: Trophy, color: 'text-yellow-600' },
    { label: 'Interactions', value: metrics.totalInteractions, icon: MessageSquare, color: 'text-orange-600' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>

      <div className="grid grid-cols-5 gap-4">
        {metricCards.map((m) => (
          <div key={m.label} className="border border-border rounded-lg p-4 bg-card">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <m.icon className={`h-4 w-4 ${m.color}`} />
              {m.label}
            </div>
            <p className="text-2xl font-bold">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Pipeline Summary */}
        <div className="border border-border rounded-lg p-4 bg-card">
          <h3 className="font-semibold mb-3">Pipeline</h3>
          <div className="space-y-2">
            {pipeline.map((p) => (
              <div key={p.stage} className="flex items-center justify-between">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${stageColors[p.stage] || 'bg-gray-100'}`}>
                  {stageLabels[p.stage] || p.stage}
                </span>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-muted-foreground">{p.count} deals</span>
                  <span className="font-medium">{formatCurrency(p.totalValue)}</span>
                </div>
              </div>
            ))}
            {pipeline.length === 0 && <p className="text-sm text-muted-foreground">No deals yet</p>}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="border border-border rounded-lg p-4 bg-card">
          <h3 className="font-semibold mb-3">Recent Activity</h3>
          <div className="space-y-2">
            {recentActivities.map((a) => (
              <div key={a.id} className="flex items-start gap-2 text-sm">
                <span className="text-muted-foreground shrink-0">{formatRelativeTime(a.createdAt)}</span>
                <span>{a.description}</span>
              </div>
            ))}
            {recentActivities.length === 0 && <p className="text-sm text-muted-foreground">No activity yet</p>}
          </div>
        </div>
      </div>

      {/* AI Insights */}
      <div className="border border-border rounded-lg p-4 bg-card">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">AI Insights</h3>
          <button
            onClick={handleLoadAIInsights}
            disabled={loadingAI}
            className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            {loadingAI ? 'Analyzing...' : 'Get Next Actions'}
          </button>
        </div>
        {aiInsights?.actions?.length > 0 ? (
          <div className="space-y-2">
            {aiInsights.actions.map((action: any, i: number) => (
              <div key={i} className="flex items-start gap-3 p-2 rounded bg-accent">
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                  action.priority === 'high' ? 'bg-red-100 text-red-800' :
                  action.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {action.priority}
                </span>
                <div>
                  <p className="text-sm font-medium">{action.entityName} — {action.action}</p>
                  <p className="text-xs text-muted-foreground">{action.reason}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Click "Get Next Actions" to get AI-powered recommendations.</p>
        )}
      </div>
    </div>
  );
}
