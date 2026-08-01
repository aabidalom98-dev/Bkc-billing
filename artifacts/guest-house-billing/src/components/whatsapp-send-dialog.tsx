import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, X } from 'lucide-react';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

/** Normalise any Indian mobile number to E.164 digits (no +) */
export function normalisePhone(raw: string): string {
  let p = raw.replace(/[\s\-\(\)+]/g, '');
  if (p.startsWith('0')) p = '91' + p.slice(1);
  if (!p.startsWith('91')) p = '91' + p;
  return p;
}

function isValidNumber(n: string) {
  return n.replace(/\D/g, '').length >= 10;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  guestNumber: string;
  invoiceNumber?: string;
  /** True when the device supports Web Share API with file attachments (mobile). */
  canShareDirect?: boolean;
  onSend: (numbers: string[]) => Promise<void>;
}

export function WhatsAppSendDialog({
  open,
  onOpenChange,
  guestNumber,
  canShareDirect = false,
  onSend,
}: Props) {
  // Pre-populate with guest's number if valid (used only on desktop fallback)
  const initialNumbers = isValidNumber(guestNumber) ? [guestNumber.replace(/\D/g, '')] : [];
  const [numbers, setNumbers] = useState<string[]>(initialNumbers);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  // Reset state when dialog opens
  const handleOpenChange = (v: boolean) => {
    if (v) {
      setNumbers(isValidNumber(guestNumber) ? [guestNumber.replace(/\D/g, '')] : []);
      setInput('');
      setError('');
    }
    onOpenChange(v);
  };

  const addNumber = () => {
    const cleaned = input.trim();
    if (!isValidNumber(cleaned)) return;
    const digits = cleaned.replace(/\D/g, '');
    if (!numbers.includes(digits)) {
      setNumbers((p) => [...p, digits]);
    }
    setInput('');
  };

  const removeNumber = (n: string) => setNumbers((p) => p.filter((x) => x !== n));

  const handleSend = async () => {
    if (!canShareDirect && numbers.length === 0) {
      setError('Add at least one number to send to.');
      return;
    }
    setError('');
    setSending(true);
    try {
      await onSend(numbers.map(normalisePhone));
      onOpenChange(false);
    } catch (err: unknown) {
      // navigator.share throws an AbortError if the user dismisses the share sheet — not a real error
      if (err instanceof Error && err.name === 'AbortError') {
        onOpenChange(false);
        return;
      }
      console.error('Send failed:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
            Send Invoice via WhatsApp
          </DialogTitle>
          <DialogDescription asChild>
            {canShareDirect ? (
              /* Mobile — Web Share API available */
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>
                  Tap <strong>Share Invoice PDF</strong> below. Your device's share sheet will
                  open — select <strong>WhatsApp</strong>, choose the contact or group, and send.
                </p>
                <p className="text-emerald-600 font-medium">
                  ✅ The PDF will be attached automatically — no manual steps needed.
                </p>
              </div>
            ) : (
              /* Desktop fallback */
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>Two things happen when you tap <strong>Send Invoice</strong>:</p>
                <ol className="list-decimal list-inside space-y-0.5 pl-1">
                  <li>The invoice <strong>PDF downloads</strong> to your device.</li>
                  <li>WhatsApp opens for each number with a pre-filled message.</li>
                </ol>
                <p className="text-amber-600 font-medium">
                  ⚠️ WhatsApp cannot attach files automatically on desktop — tap the 📎 icon in
                  WhatsApp, choose the downloaded PDF, then hit send.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  💡 For direct PDF sharing, open this page on your mobile phone.
                </p>
              </div>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Phone number section — only needed for desktop fallback */}
        {!canShareDirect && (
          <div className="space-y-4 py-2">
            {/* Current number list */}
            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground mb-2 block">
                Send To
              </Label>
              {numbers.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No numbers added yet.</p>
              ) : (
                <div className="space-y-2">
                  {numbers.map((n) => (
                    <div
                      key={n}
                      className="flex items-center justify-between bg-muted rounded px-3 py-2 text-sm font-mono"
                    >
                      <span>{n}</span>
                      <button
                        onClick={() => removeNumber(n)}
                        className="text-muted-foreground hover:text-destructive ml-3"
                        aria-label="Remove"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add number input */}
            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground mb-2 block">
                Add Number
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. 9876543210"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addNumber()}
                  className="font-mono"
                  inputMode="numeric"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={addNumber}
                  disabled={!isValidNumber(input)}
                  aria-label="Add number"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="text-sm text-destructive px-0 py-1">{error}</p>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={sending}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={sending || (!canShareDirect && numbers.length === 0)}
            className="bg-[#25D366] hover:bg-[#1da851] text-white border-0 min-w-[160px]"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <WhatsAppIcon className="w-4 h-4 mr-2" />
                {canShareDirect ? 'Share Invoice PDF' : 'Send Invoice'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
