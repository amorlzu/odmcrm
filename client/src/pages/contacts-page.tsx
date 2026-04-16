import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '@/lib/api-client';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import { Plus, Mail, Phone } from 'lucide-react';

export function ContactsPage() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const params: Record<string, string> = { page: String(page), limit: '20' };
    if (search) params.search = search;
    if (status) params.status = status;
    api.contacts.list(params).then((res) => {
      setContacts(res.data);
      setTotal(res.total);
    });
  }, [page, search, status]);

  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', title: '', notes: '' });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const contact = await api.contacts.create({
      ...form,
      email: form.email || null,
      phone: form.phone || null,
      title: form.title || null,
      notes: form.notes || null,
    });
    setShowForm(false);
    setForm({ firstName: '', lastName: '', email: '', phone: '', title: '', notes: '' });
    navigate(`/contacts/${contact.id}`);
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Contacts</h2>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" /> Add Contact
        </button>
      </div>

      {/* Quick Add Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="border border-border rounded-lg p-4 bg-card space-y-3">
          <h3 className="font-semibold">New Contact</h3>
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="First name *" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input placeholder="Last name *" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-1.5 border border-border rounded-md text-sm">Cancel</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Search contacts..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 max-w-xs px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-1.5 border border-border rounded-md text-sm bg-background"
        >
          <option value="">All Statuses</option>
          <option value="lead">Lead</option>
          <option value="prospect">Prospect</option>
          <option value="customer">Customer</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="churned">Churned</option>
        </select>
      </div>

      {/* Contact List */}
      <div className="border border-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Name</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Email</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Phone</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-2 text-sm font-medium text-muted-foreground">Created</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id} className="border-t border-border hover:bg-accent cursor-pointer" onClick={() => navigate(`/contacts/${c.id}`)}>
                <td className="px-4 py-2.5 text-sm font-medium">{c.firstName} {c.lastName}{c.title && <span className="text-muted-foreground font-normal ml-1">({c.title})</span>}</td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{c.email || '—'}</td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{c.phone || '—'}</td>
                <td className="px-4 py-2.5">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    c.status === 'customer' ? 'bg-green-100 text-green-800' :
                    c.status === 'lead' ? 'bg-blue-100 text-blue-800' :
                    c.status === 'prospect' ? 'bg-yellow-100 text-yellow-800' :
                    c.status === 'churned' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>{c.status}</span>
                </td>
                <td className="px-4 py-2.5 text-sm text-muted-foreground">{formatDate(c.createdAt)}</td>
              </tr>
            ))}
            {contacts.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">No contacts found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="px-3 py-1 border border-border rounded-md disabled:opacity-50">Previous</button>
          <span className="text-muted-foreground">Page {page} of {totalPages} ({total} total)</span>
          <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="px-3 py-1 border border-border rounded-md disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
}
