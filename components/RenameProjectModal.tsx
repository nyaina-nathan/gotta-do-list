'use client';

import { useId, useState, type FormEvent } from 'react';
import type { ProjectDto } from '@/types/project.types';
import ModalShell from './ModalShell';

type Props = {
  project: ProjectDto;
  onRename: (id: string, title: string) => Promise<boolean>;
  onClose: () => void;
};

const FIELD_CLASS =
  'h-11 w-full rounded-[14px] border border-line bg-canvas/70 px-3.5 text-sm font-medium text-ink placeholder:text-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-accent focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-50';

const SECONDARY_BUTTON =
  'pressable h-11 flex-1 rounded-full border border-line bg-white text-sm font-semibold text-ink-soft hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50';

export default function RenameProjectModal({ project, onRename, onClose }: Props) {
  const [title, setTitle] = useState(project.title);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const titleId = useId();
  const inputId = useId();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    const trimmed = title.trim();
    if (!trimmed) {
      setError('Project title is required');
      return;
    }
    if (trimmed === project.title) {
      onClose();
      return;
    }

    setLoading(true);
    setError('');
    try {
      const ok = await onRename(project.id, trimmed);
      if (ok) {
        onClose();
      } else {
        setError('Failed to rename project. A project with this name may already exist.');
      }
    } catch {
      setError('Failed to rename project. A project with this name may already exist.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell titleId={titleId} title="Rename project" onClose={onClose} closeDisabled={loading}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" d="M12 7.5v5M12 16.2v.1" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor={inputId} className="mb-1.5 block text-xs font-semibold text-ink-soft">
            Project title
          </label>
          <input
            id={inputId}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={loading}
            autoFocus
            maxLength={255}
            className={FIELD_CLASS}
            placeholder="Project name"
          />
        </div>

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row">
          <button type="button" onClick={onClose} disabled={loading} className={SECONDARY_BUTTON}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="pressable flex h-11 flex-1 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white motion-reduce:animate-none" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
