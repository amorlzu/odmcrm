import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Loader2, Users, Building2, Handshake, MessageSquare, ArrowLeft } from 'lucide-react';
import { DropZone } from '@/components/ingest/drop-zone';
import { UrlInput } from '@/components/ingest/url-input';
import { TextPaste } from '@/components/ingest/text-paste';
import { ExtractedDataReview } from '@/components/ingest/extracted-data-review';
import { api } from '@/lib/api-client';
import type { IngestResponse, ExtractedData, IngestConfirmResponse } from '@odm-crm/shared';

type State = 'idle' | 'extracting' | 'reviewing' | 'saving' | 'success';

export function IngestPage() {
  const [state, setState] = useState<State>('idle');
  const [extractionId, setExtractionId] = useState('');
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngestConfirmResponse | null>(null);

  const reset = () => {
    setState('idle');
    setExtractionId('');
    setExtractedData(null);
    setError(null);
    setResult(null);
  };

  const handleExtraction = async (promise: Promise<IngestResponse>) => {
    setError(null);
    setState('extracting');
    try {
      const res = await promise;
      setExtractionId(res.extractionId);
      setExtractedData(res.extractedData);
      setState('reviewing');
    } catch (err: any) {
      setError(err.message || 'Extraction failed');
      setState('idle');
    }
  };

  const handleFile = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    // Use raw fetch for multipart
    handleExtraction(
      fetch('/api/ingest/upload', { method: 'POST', body: formData })
        .then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => ({ error: res.statusText }));
            throw new Error(err.error || `Upload failed: ${res.status}`);
          }
          return res.json();
        })
    );
  };

  const handleUrl = (url: string) => {
    handleExtraction(api.ingest.fromUrl(url));
  };

  const handleText = (text: string) => {
    handleExtraction(api.ingest.fromText(text));
  };

  const handleConfirm = async (data: {
    extractionId: string;
    contacts: any[];
    organizations: any[];
    deals: any[];
    interactions: any[];
  }) => {
    setState('saving');
    try {
      const res = await api.ingest.confirm(data);
      setResult(res);
      setState('success');
    } catch (err: any) {
      setError(err.message || 'Failed to save');
      setState('reviewing');
    }
  };

  if (state === 'success' && result) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold tracking-tight">Import Complete</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {result.organizations.length > 0 && (
            <ResultCard icon={Building2} label="Organizations" count={result.organizations.length} />
          )}
          {result.contacts.length > 0 && (
            <ResultCard icon={Users} label="Contacts" count={result.contacts.length} />
          )}
          {result.deals.length > 0 && (
            <ResultCard icon={Handshake} label="Deals" count={result.deals.length} />
          )}
          {result.interactions.length > 0 && (
            <ResultCard icon={MessageSquare} label="Interactions" count={result.interactions.length} />
          )}
        </div>

        <div className="flex gap-3 pt-4">
          <Link
            to="/contacts"
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90"
          >
            View Contacts
          </Link>
          <Link
            to="/deals"
            className="px-4 py-2 border border-input bg-background rounded-md text-sm font-medium hover:bg-accent"
          >
            View Deals
          </Link>
          <button
            onClick={reset}
            className="px-4 py-2 border border-input bg-background rounded-md text-sm font-medium hover:bg-accent"
          >
            Import More
          </button>
        </div>
      </div>
    );
  }

  if (state === 'extracting') {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
        <h3 className="text-lg font-semibold text-foreground">Analyzing with AI...</h3>
        <p className="text-sm text-muted-foreground mt-2">Extracting contacts, organizations, and deals</p>
      </div>
    );
  }

  if (state === 'reviewing' && extractedData) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <button onClick={reset} className="p-1 rounded hover:bg-accent">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h2 className="text-2xl font-bold tracking-tight">Smart Import</h2>
        </div>
        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}
        <ExtractedDataReview
          data={extractedData}
          extractionId={extractionId}
          onConfirm={handleConfirm}
          onCancel={reset}
          saving={state === 'saving'}
        />
      </div>
    );
  }

  // Idle state
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Sparkles className="h-6 w-6 text-primary" />
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Smart Import</h2>
          <p className="text-sm text-muted-foreground">Import data from files, URLs, or pasted text using AI extraction</p>
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            File Upload
          </h3>
          <DropZone onFile={handleFile} disabled={state === 'extracting'} />
        </div>

        <div className="rounded-lg border border-border bg-card p-6 flex flex-col">
          <UrlInput onSubmit={handleUrl} disabled={state === 'extracting'} />
        </div>

        <div className="rounded-lg border border-border bg-card p-6 flex flex-col">
          <TextPaste onSubmit={handleText} onImage={handleFile} disabled={state === 'extracting'} />
        </div>
      </div>
    </div>
  );
}

function ResultCard({ icon: Icon, label, count }: { icon: React.ElementType; label: string; count: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 text-center">
      <Icon className="h-6 w-6 mx-auto text-primary mb-2" />
      <p className="text-2xl font-bold text-foreground">{count}</p>
      <p className="text-xs text-muted-foreground">{label} created</p>
    </div>
  );
}
