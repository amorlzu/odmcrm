import { useState, useCallback } from 'react';
import { ClipboardPaste, Loader2 } from 'lucide-react';

interface TextPasteProps {
  onSubmit: (text: string) => void;
  disabled?: boolean;
}

export function TextPaste({ onSubmit, disabled }: TextPasteProps) {
  const [text, setText] = useState('');

  const handleSubmit = () => {
    if (text.trim() && !disabled) {
      onSubmit(text.trim());
    }
  };

  const handlePaste = useCallback(async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        if (item.types.includes('image/png')) {
          const blob = await item.getType('image/png');
          const file = new File([blob], 'pasted-image.png', { type: 'image/png' });
          // Treat image paste as file upload — emit a synthetic event
          const dt = new DataTransfer();
          dt.items.add(file);
          const input = document.createElement('input');
          input.type = 'file';
          // We can't easily emit the file directly, so use the text approach
          // Convert to base64 and use text submission with a special marker
          // Actually, let's use the parent component's onFile handler via a custom event
          setText('[Image pasted — please use drag & drop for images]');
          return;
        }
      }
    } catch {
      // Fallback to reading text from clipboard
    }

    try {
      const clipText = await navigator.clipboard.readText();
      setText(clipText);
    } catch {
      // Ignore
    }
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 mb-1">
        <ClipboardPaste className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-sm font-medium text-foreground">Paste Text</h3>
      </div>
      <p className="text-xs text-muted-foreground">Paste email content, notes, or any text with contact info</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste your text here...&#10;&#10;e.g., &quot;Met with John Smith from Acme Corp today. His email is john@acme.com and he's interested in a $50,000 deal.&quot;"
        disabled={disabled}
        rows={6}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-50"
      />
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={handlePaste}
          disabled={disabled}
          className="px-3 py-2 border border-input bg-background rounded-md text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          Paste from Clipboard
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!text.trim() || disabled}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {disabled ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Analyze'}
        </button>
      </div>
    </div>
  );
}
