import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { Plus, Trash2, Tag } from 'lucide-react';

export function SettingsPage() {
  const [tags, setTags] = useState<any[]>([]);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#2563eb');

  useEffect(() => {
    api.tags.list().then(setTags);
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

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Settings</h2>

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
