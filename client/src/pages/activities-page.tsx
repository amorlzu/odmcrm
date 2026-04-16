import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { formatRelativeTime } from '@/lib/utils';

export function ActivitiesPage() {
  const [activities, setActivities] = useState<any[]>([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.activities.list({ page: String(page), limit: '50' }).then((r) => setActivities(r.data));
  }, [page]);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold tracking-tight">Activity Feed</h2>
      <div className="space-y-2">
        {activities.map((a) => (
          <div key={a.id} className="border border-border rounded-lg p-3 bg-card flex items-start gap-3">
            <span className="text-xs text-muted-foreground shrink-0 w-20">{formatRelativeTime(a.createdAt)}</span>
            <div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                a.type.includes('created') ? 'bg-green-100 text-green-800' :
                a.type.includes('updated') ? 'bg-blue-100 text-blue-800' :
                a.type.includes('deleted') ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>{a.type.replace(/_/g, ' ')}</span>
              <p className="text-sm mt-1">{a.description}</p>
            </div>
          </div>
        ))}
        {activities.length === 0 && <p className="text-sm text-muted-foreground">No activity yet</p>}
      </div>
      <button onClick={() => setPage(page + 1)} className="px-4 py-1.5 border border-border rounded-md text-sm">Load More</button>
    </div>
  );
}
