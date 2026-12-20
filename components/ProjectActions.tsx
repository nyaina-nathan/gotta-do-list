'use client';

import { useRef, useState } from 'react';
import type { ListDto } from '@/types/list.types';

type Props = {
  project: ListDto;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => void;
};

export default function ProjectActions({ project, onRename, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(project.title);
  const submittedRef = useRef(false);

  function startEdit() {
    setEditValue(project.title);
    submittedRef.current = false;
    setEditing(true);
  }

  async function handleRename() {
    if (submittedRef.current) return;

    const title = editValue.trim();
    if (!title || title === project.title) {
      setEditing(false);
      return;
    }

    submittedRef.current = true;
    setEditing(false);
    await onRename(project.id, title);
  }

  if (editing) {
    return (
      <input
        autoFocus
        aria-label="Project title"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleRename}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleRename();
          if (e.key === 'Escape') {
            submittedRef.current = true;
            setEditing(false);
          }
        }}
        className="h-9 min-w-0 max-w-[220px] flex-1 rounded-[12px] border border-accent bg-white px-2.5 text-base font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onClick={startEdit}
        aria-label="Rename project"
        className="pressable flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-accent-soft hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => onDelete(project.id)}
        aria-label="Delete project"
        className="pressable flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
