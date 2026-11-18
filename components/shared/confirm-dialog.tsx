"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/**
 * Confirmation dialog, optionally asking for a reason (cancel / complaint).
 * Controlled from the parent via `open` + `onOpenChange`.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  reason,
  reasonPresets,
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  /** When set, a required reason textarea is shown with this label. */
  reason?: string;
  reasonPresets?: string[];
  loading?: boolean;
  onConfirm: (reason: string) => void;
}) {
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const invalid = !!reason && text.trim().length < 5;

  const close = (o: boolean) => {
    if (!o) {
      setText("");
      setTouched(false);
    }
    onOpenChange(o);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {reason && (
          <div className="space-y-2">
            <Label htmlFor="confirm-reason">{reason}</Label>
            {reasonPresets && (
              <div className="flex flex-wrap gap-2">
                {reasonPresets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setText(p)}
                    className="rounded-full border px-3 py-1 text-xs transition hover:border-primary hover:text-primary data-[on=true]:border-primary data-[on=true]:bg-secondary data-[on=true]:text-primary"
                    data-on={text === p}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
            <Textarea
              id="confirm-reason"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => setTouched(true)}
              rows={3}
              maxLength={500}
              placeholder="Tulis alasan…"
              aria-invalid={touched && invalid}
            />
            {touched && invalid && <p className="text-xs text-destructive">Alasan minimal 5 karakter.</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => close(false)} disabled={loading}>
            Kembali
          </Button>
          <Button
            size="lg"
            variant={destructive ? "destructive" : "default"}
            disabled={loading}
            onClick={() => {
              setTouched(true);
              if (invalid) return;
              onConfirm(text.trim());
            }}
          >
            {loading && <Loader2 className="animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
