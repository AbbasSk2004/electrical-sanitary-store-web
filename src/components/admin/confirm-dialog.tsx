'use client';

import * as React from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert } from '@/components/ui/feedback';

/**
 * Confirmation before something the owner cannot undo.
 *
 * ## Why every destructive action goes through this
 *
 * Two of the deletes in this system are irreversible: a product with no history is
 * genuinely removed, and a stock adjustment writes a correction that cannot be
 * "unwritten". A row-action menu places "Delete" a thumb's width from "Edit", so a
 * confirmation is not ceremony — it is the thing that makes a mis-tap recoverable.
 *
 * The dialog names the specific record ("Delete “Copper wire 2.5mm” ?") rather than
 * saying "this item". A generic confirmation is one people learn to click through;
 * a specific one is read.
 *
 * The error is rendered *inside* the dialog rather than as a toast, so a rule the
 * server refuses ("this product is on 3 sales") appears next to the button that
 * triggered it, while the dialog stays open for the owner to reconsider.
 */
export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Styles the confirm button as destructive. */
  destructive?: boolean;
  isPending?: boolean;
  error?: string | null;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  destructive = true,
  isPending = false,
  error,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (!isPending ? onOpenChange(next) : undefined)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription asChild>
            <div>{description}</div>
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <div className="mt-1">
            <Alert tone="error">{error}</Alert>
          </div>
        ) : null}

        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            type="button"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => void onConfirm()}
            isLoading={isPending}
            type="button"
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A confirmation wired to a mutation.
 *
 * Encapsulates the loop every destructive action follows: open, confirm, run, keep
 * the dialog open on failure to show why, close on success. Doing this by hand in
 * each screen is where "the dialog closed but nothing happened" bugs come from.
 */
export function useConfirmAction() {
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const request = React.useCallback(() => {
    setError(null);
    setOpen(true);
  }, []);

  const close = React.useCallback(() => {
    setOpen(false);
    setError(null);
  }, []);

  return { open, error, setError, request, close, setOpen };
}
