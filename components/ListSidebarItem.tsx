'use client';

import { useState } from 'react';
import type { ListDto } from '@/types/list.types';

type Props = {
  list: ListDto;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => void;
};

export default function ListSidebarItem({ list, isSelected, onSelect, onRename, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(list.title);

  async function handleRename() {
    const title = editValue.trim();
    if (!title) {
      setEditing(false);
      return;
    }
    const ok = await onRename(list.id, title);
    if (ok) setEditing(false);
    else setEditing(false);
  }

  function startEdit() {
    setEditValue(list.title);
    setEditing(true);
  }

  return (
    <div
      className={`list-row group relative flex items-center rounded-[14px] transition-colors ${
        isSelected
          ? 'bg-white text-ink shadow-pill'
          : 'text-ink-soft hover:bg-white/60 hover:text-ink'
      }`}
    >
      {editing ? (
        <input
          autoFocus
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRename();
            if (e.key === 'Escape') setEditing(false);
          }}
          className="my-1 ml-1.5 mr-1.5 min-w-0 flex-1 rounded-[10px] border border-accent bg-white px-2.5 py-1.5 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
      ) : (
        <>
          <button
            type="button"
            onClick={() => onSelect(list.id)}
            aria-current={isSelected ? 'page' : undefined}
            className="list-select flex min-w-0 flex-1 items-center gap-2 rounded-[14px] py-2.5 pl-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${isSelected ? 'bg-accent' : 'bg-line-strong'}`}
              aria-hidden="true"
            />
            <span className={`truncate ${isSelected ? 'font-bold text-ink' : 'font-medium'}`}>
              {list.title}
            </span>
          </button>

          <div className="list-actions absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-full p-0.5">
            <button
              type="button"
              onClick={startEdit}
              aria-label="Rename list"
              className="pressable flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-accent-soft hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onDelete(list.id)}
              aria-label="Delete list"
              className="pressable flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
