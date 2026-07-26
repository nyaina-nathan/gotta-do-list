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
      className={`group flex items-center gap-1 rounded px-1 ${
        isSelected ? 'bg-primary/10' : 'hover:bg-gray-50'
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
          className="flex-1 min-w-0 px-2 py-1.5 text-sm border-2 border-primary rounded text-text bg-white focus:outline-none"
        />
      ) : (
        <>
          <button
            type="button"
            onClick={() => onSelect(list.id)}
            className={`flex-1 min-w-0 text-left truncate px-2 py-1.5 text-sm font-semibold transition-colors ${
              isSelected ? 'text-primary' : 'text-text hover:text-primary'
            }`}
          >
            {list.title}
          </button>
          <button
            type="button"
            onClick={startEdit}
            aria-label="Rename list"
            className="opacity-0 group-hover:opacity-100 text-text/40 hover:text-secondary transition p-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onDelete(list.id)}
            aria-label="Delete list"
            className="opacity-0 group-hover:opacity-100 text-text/40 hover:text-danger transition p-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
