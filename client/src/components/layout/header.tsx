import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '@/lib/api-client';

export function Header() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any>(null);
  const [showResults, setShowResults] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (q.length < 2) {
      setResults(null);
      setShowResults(false);
      return;
    }
    const res = await api.search.global(q);
    setResults(res);
    setShowResults(true);
  };

  const goTo = (path: string) => {
    setShowResults(false);
    setQuery('');
    navigate(path);
  };

  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-6 gap-4">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search contacts, organizations, deals..."
          className="w-full pl-10 pr-4 py-1.5 rounded-md border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
        />
        {showResults && results && (
          <div className="absolute top-full mt-1 left-0 right-0 bg-card border border-border rounded-lg shadow-lg z-50 max-h-80 overflow-auto">
            {results.contacts?.length > 0 && (
              <div className="p-2">
                <p className="text-xs font-medium text-muted-foreground px-2 mb-1">Contacts</p>
                {results.contacts.map((c: any) => (
                  <button key={c.id} onClick={() => goTo(`/contacts/${c.id}`)} className="w-full text-left px-2 py-1.5 rounded hover:bg-accent text-sm">
                    {c.firstName} {c.lastName} {c.email && <span className="text-muted-foreground">({c.email})</span>}
                  </button>
                ))}
              </div>
            )}
            {results.organizations?.length > 0 && (
              <div className="p-2 border-t border-border">
                <p className="text-xs font-medium text-muted-foreground px-2 mb-1">Organizations</p>
                {results.organizations.map((o: any) => (
                  <button key={o.id} onClick={() => goTo(`/organizations/${o.id}`)} className="w-full text-left px-2 py-1.5 rounded hover:bg-accent text-sm">
                    {o.name} {o.industry && <span className="text-muted-foreground">({o.industry})</span>}
                  </button>
                ))}
              </div>
            )}
            {results.deals?.length > 0 && (
              <div className="p-2 border-t border-border">
                <p className="text-xs font-medium text-muted-foreground px-2 mb-1">Deals</p>
                {results.deals.map((d: any) => (
                  <button key={d.id} onClick={() => goTo(`/deals/${d.id}`)} className="w-full text-left px-2 py-1.5 rounded hover:bg-accent text-sm">
                    {d.title} <span className="text-muted-foreground">({d.stage})</span>
                  </button>
                ))}
              </div>
            )}
            {(!results.contacts?.length && !results.organizations?.length && !results.deals?.length) && (
              <p className="p-4 text-sm text-muted-foreground text-center">No results found</p>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
