import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { Plus, Trash2, Key, Check, AlertCircle, Loader2, Zap } from 'lucide-react';

export function SettingsPage() {
  const [tags, setTags] = useState<any[]>([]);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#2563eb');

  // API Key state
  const [maskedKey, setMaskedKey] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [keyStatus, setKeyStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [testError, setTestError] = useState('');

  useEffect(() => {
    api.tags.list().then(setTags);
    api.settings.get().then((res) => {
      setMaskedKey(res.anthropicApiKey);
      setHasApiKey(res.hasApiKey);
    });
  }, []);

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.tags.create({ name: tagName, color: tagColor });
    setTagName('');
    api.tags.list().then(setTags);
  };

  const handleDeleteTag = async (id: string) => {
    if (!confirm('Delete this tag?')) return;
    await api.tags.delete(id);
    api.tags.list().then(setTags);
  };

  const handleSaveKey = async () => {
    if (!newKey.trim()) return;
    setKeyStatus('saving');
    setTestStatus('idle');
    try {
      const res = await api.settings.setApiKey(newKey.trim());
      setMaskedKey(res.anthropicApiKey);
      setHasApiKey(res.hasApiKey);
      setNewKey('');
      setKeyStatus('saved');
      setTimeout(() => setKeyStatus('idle'), 2000);
    } catch {
      setKeyStatus('error');
    }
  };

  const handleTestKey = async () => {
    setTestStatus('testing');
    setTestError('');
    try {
      const res = await api.settings.testApiKey();
      setTestStatus(res.success ? 'success' : 'failed');
      if (!res.success) setTestError(res.error || 'Unknown error');
    } catch {
      setTestStatus('failed');
      setTestError('Request failed');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Settings</h2>

      {/* API Key */}
      <div className="border border-border rounded-lg p-4 bg-card">
        <h3 className="font-semibold mb-1 flex items-center gap-2">
          <Key className="h-4 w-4" />
          Anthropic API Key
        </h3>
        <p className="text-xs text-muted-foreground mb-3">
          Required for AI features (contact summaries, deal analysis, smart import).{' '}
          <a href="https://console.anthropic.com/" target="_blank" rel="noreferrer" className="text-primary hover:underline">
            Get an API key
          </a>
        </p>

        {hasApiKey ? (
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-600 bg-green-500/10 px-2 py-1 rounded">
              <Check className="h-3 w-3" /> Key configured
            </span>
            <span className="text-xs text-muted-foreground font-mono">{maskedKey}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 mb-3 text-xs text-destructive">
            <AlertCircle className="h-3.5 w-3.5" />
            No API key set — AI features will not work
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="password"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder={hasApiKey ? 'Enter new key to replace...' : 'sk-ant-...'}
            className="flex-1 px-3 py-1.5 border border-border rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={handleSaveKey}
            disabled={!newKey.trim() || keyStatus === 'saving'}
            className="px-4 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {keyStatus === 'saving' ? 'Saving...' : keyStatus === 'saved' ? 'Saved!' : 'Save'}
          </button>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={handleTestKey}
            disabled={!hasApiKey || testStatus === 'testing'}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-border bg-background rounded-md text-sm font-medium hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {testStatus === 'testing' ? (
              <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Testing...</>
            ) : (
              <><Zap className="h-3.5 w-3.5" /> Test Connection</>
            )}
          </button>

          {testStatus === 'success' && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-600">
              <Check className="h-3.5 w-3.5" /> API key is valid and working
            </span>
          )}
          {testStatus === 'failed' && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="h-3.5 w-3.5" /> {testError}
            </span>
          )}
        </div>
      </div>

      {/* Tags */}
      <div className="border border-border rounded-lg p-4 bg-card">
        <h3 className="font-semibold mb-3">Manage Tags</h3>

        <form onSubmit={handleCreateTag} className="flex gap-2 mb-4">
          <input value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder="Tag name" required className="flex-1 px-3 py-1.5 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
          <input type="color" value={tagColor} onChange={(e) => setTagColor(e.target.value)} className="w-10 h-8 border border-border rounded cursor-pointer" />
          <button type="submit" className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm">
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        <div className="space-y-1">
          {tags.map((tag) => (
            <div key={tag.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-accent rounded">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color || '#888' }} />
              <span className="text-sm flex-1">{tag.name}</span>
              <button onClick={() => handleDeleteTag(tag.id)} className="p-1 text-muted-foreground hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {tags.length === 0 && <p className="text-sm text-muted-foreground px-2">No tags created yet</p>}
        </div>
      </div>
    </div>
  );
}
