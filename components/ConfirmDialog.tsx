'use client';

import { useId, useState, type ReactNode } from 'react';
import ModalShell from './ModalShell';

type Props = {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  loadingLabel?: string;
  errorMessage?: string;
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
};

const SECONDARY_BUTTON =
  'pressable h-11 flex-1 rounded-full border border-line bg-white text-sm font-semibold text-ink-soft hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50';

const DANGER_BUTTON =
  'pressable flex h-11 flex-1 items-center justify-center rounded-full bg-danger text-sm font-semibold text-white hover:bg-[#8f2635] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  loadingLabel = 'Working...',
  errorMessage = 'Something went wrong',
  onConfirm,
  onClose,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  const messageId = useId();

  async function handleConfirm() {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const ok = await onConfirm();
      if (ok) {
        onClose();
      } else {
        setError(errorMessage);
      }
    } catch {
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      titleId={titleId}
      describedById={messageId}
      title={title}
      onClose={onClose}
      closeDisabled={loading}
    >
      <p id={messageId} className="text-sm font-medium leading-relaxed text-ink-soft">
        {message}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
        >
          <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 7.5v5M12 16.2v.1" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row">
        <button type="button" onClick={onClose} disabled={loading} className={SECONDARY_BUTTON}>
          Cancel
        </button>
        <button type="button" onClick={handleConfirm} disabled={loading} className={DANGER_BUTTON}>
          {loading ? (
            <>
              <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white motion-reduce:animate-none" />
              {loadingLabel}
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </ModalShell>
  );
}
