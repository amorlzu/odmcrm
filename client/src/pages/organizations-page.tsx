import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { Plus, Building2 } from 'lucide-react';

export function OrganizationsPage() {
  const [orgs, setOrgs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', website: '', industry: '', size: '' as any, phone: '', notes: '' });
  const navigate = useNavigate();

  useEffect(() => {
    const params: Record<string, string> = { page: String(page), limit: '20' };
    if (search) params.search = search;
    api.organizations.list(params).then((res) => {
      setOrgs(res.data);
      setTotal(res.total);
    });
  }, [page, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const org = await api.organizations.create({
      ...form,
      website: form.website || null,
      industry: form.industry || null,
      size: form.size || null,
      phone: form.phone || null,
      notes: form.notes || null,
    });
    setShowForm(false);
    navigate(`/organizations/${org.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Organizations</h2>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
          <Plus className="h-4 w-4" /> Add Organization
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="border border-border rounded-lg p-4 bg-card space-y-3">
          <h3 className="font-semibold">New Organization</h3>
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input placeholder="Website" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input placeholder="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm bg-background">
              <option value="">Size</option>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
              <option value="enterprise">Enterprise</option>
            </select>
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <textarea placeholder="Notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-1.5 border border-border rounded-md text-sm h-16 resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-1.5 border border-border rounded-md text-sm">Cancel</button>
          </div>
        </form>
      )}

      <input type="text" placeholder="Search organizations..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="max-w-xs px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />

      <div className="border border-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Name</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Industry</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Size</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Website</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Created</th>
            </tr>
          </thead>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.id} className="border-t border-border hover:bg-accent cursor-pointer" onClick={() => navigate(`/organizations/${o.id}`)}>
                <td className="px-4 py-2.5 text-sm font-medium">{o.name}</td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{o.industry || '—'}</td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{o.size || '—'}</td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{o.website || '—'}</td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
            {orgs.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">No organizations found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
