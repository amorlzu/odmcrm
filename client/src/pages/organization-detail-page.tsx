import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { ArrowLeft, Globe, Phone, MapPin, Trash2 } from 'lucide-react';

export function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [org, setOrg] = useState<any>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    api.organizations.get(id).then(setOrg);
    api.contacts.list({ organizationId: id }).then((r) => setContacts(r.data));
    api.deals.list({ organizationId: id }).then((r) => setDeals(r.data));
  }, [id]);

  const handleDelete = async () => {
    if (!id || !confirm('Delete this organization?')) return;
    await api.organizations.delete(id);
    navigate('/organizations');
  };

  if (!org) return <div className="text-muted-foreground">Loading...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/organizations')} className="p-1.5 hover:bg-accent rounded-md"><ArrowLeft className="h-4 w-4" /></button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold tracking-tight">{org.name}</h2>
          {org.industry && <p className="text-sm text-muted-foreground">{org.industry}</p>}
        </div>
        <button onClick={handleDelete} className="flex items-center gap-1.5 px-3 py-1.5 text-destructive border border-destructive rounded-md text-sm hover:bg-destructive/10">
          <Trash2 className="h-4 w-4" /> Delete
        </button>
      </div>

      <div className="space-y-2">
        {org.website && <div className="flex items-center gap-2 text-sm"><Globe className="h-4 w-4 text-muted-foreground" /><a href={org.website} target="_blank" className="text-primary hover:underline">{org.website}</a></div>}
        {org.phone && <div className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" />{org.phone}</div>}
        {(org.city || org.state) && <div className="flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-muted-foreground" />{[org.address, org.city, org.state, org.country].filter(Boolean).join(', ')}</div>}
        {org.notes && <div className="mt-3"><h4 className="font-medium text-sm mb-1">Notes</h4><p className="text-sm text-muted-foreground whitespace-pre-wrap">{org.notes}</p></div>}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h3 className="font-semibold mb-2">Contacts ({contacts.length})</h3>
          {contacts.map((c) => (
            <div key={c.id} onClick={() => navigate(`/contacts/${c.id}`)} className="border border-border rounded-md p-2 mb-1 hover:bg-accent cursor-pointer text-sm">
              {c.firstName} {c.lastName} {c.email && <span className="text-muted-foreground">({c.email})</span>}
            </div>
          ))}
          {contacts.length === 0 && <p className="text-sm text-muted-foreground">No contacts</p>}
        </div>
        <div>
          <h3 className="font-semibold mb-2">Deals ({deals.length})</h3>
          {deals.map((d) => (
            <div key={d.id} onClick={() => navigate(`/deals/${d.id}`)} className="border border-border rounded-md p-2 mb-1 hover:bg-accent cursor-pointer text-sm flex justify-between">
              <span>{d.title}</span><span className="text-muted-foreground">{d.stage}</span>
            </div>
          ))}
          {deals.length === 0 && <p className="text-sm text-muted-foreground">No deals</p>}
        </div>
      </div>
    </div>
  );
}
