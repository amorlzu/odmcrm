import { useState, useCallback, useRef } from 'react';
import { ClipboardPaste, Loader2, ImageIcon, X } from 'lucide-react';

interface TextPasteProps {
  onSubmit: (text: string) => void;
  onImage?: (file: File) => void;
  disabled?: boolean;
}

export function TextPaste({ onSubmit, onImage, disabled }: TextPasteProps) {
  const [text, setText] = useState('');
  const [pastedImage, setPastedImage] = useState<{ file: File; url: string } | null>(null);
  const areaRef = useRef<HTMLDivElement>(null);

  const hasContent = text.trim() || pastedImage;

  const handleSubmit = () => {
    if (disabled) return;
    if (pastedImage) {
      onImage?.(pastedImage.file);
    } else if (text.trim()) {
      onSubmit(text.trim());
    }
  };

  const acceptImage = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setPastedImage({ file, url });
    setText('');
  }, []);

  const clearImage = useCallback(() => {
    if (pastedImage) {
      URL.revokeObjectURL(pastedImage.url);
    }
    setPastedImage(null);
  }, [pastedImage]);

  const handlePasteButton = useCallback(async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            const blob = await item.getType(type);
            const ext = type.split('/')[1] || 'png';
            const file = new File([blob], `pasted-image.${ext}`, { type });
            acceptImage(file);
            return;
          }
        }
      }
    } catch {
      // Clipboard API not available or no permission
    }

    try {
      const clipText = await navigator.clipboard.readText();
      clearImage();
      setText(clipText);
    } catch {
      // Ignore
    }
  }, [acceptImage, clearImage]);

  const handleNativePaste = useCallback(async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) acceptImage(file);
        return;
      }
    }
  }, [acceptImage]);

  return (
    <div
      ref={areaRef}
      tabIndex={0}
      onPaste={handleNativePaste}
      className="flex flex-col gap-3 outline-none"
    >
      <div className="flex items-center gap-2 mb-1">
        <ClipboardPaste className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-sm font-medium text-foreground">Paste Text or Image</h3>
      </div>
      <p className="text-xs text-muted-foreground">Paste email content, notes, or an image (business card, screenshot)</p>

      {pastedImage ? (
        <div className="relative rounded-md border border-primary/30 bg-primary/5 overflow-hidden">
          <button
            onClick={clearImage}
            className="absolute top-2 right-2 p-1 rounded-full bg-black/50 text-white hover:bg-black/70 z-10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <img
            src={pastedImage.url}
            alt="Pasted"
            className="w-full max-h-48 object-contain"
          />
          <div className="px-3 py-2 flex items-center gap-2 border-t border-primary/20">
            <ImageIcon className="h-4 w-4 text-primary" />
            <span className="text-sm text-foreground">{pastedImage.file.name}</span>
            <span className="text-xs text-muted-foreground">({(pastedImage.file.size / 1024).toFixed(1)} KB)</span>
          </div>
        </div>
      ) : (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Paste your text here, or Ctrl+V an image...\n\n e.g., \"Met with John Smith from Acme Corp today. His email is john@acme.com.\""}
          disabled={disabled}
          rows={6}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-50"
        />
      )}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={handlePasteButton}
          disabled={disabled}
          className="px-3 py-2 border border-input bg-background rounded-md text-sm font-medium hover:bg-accent disabled:opacity-50"
        >
          Paste from Clipboard
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!hasContent || disabled}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {disabled ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Analyze'}
        </button>
      </div>
    </div>
  );
}
