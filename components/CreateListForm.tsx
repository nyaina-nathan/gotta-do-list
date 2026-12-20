'use client';

import { useState, type FormEvent } from 'react';

type Props = {
  onCreate: (title: string) => Promise<boolean>;
};

export default function CreateListForm({ onCreate }: Props) {
  const [newListTitle, setNewListTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const title = newListTitle.trim();
    if (!title || submitting) return;

    setSubmitting(true);
    try {
      const ok = await onCreate(title);
      if (ok) setNewListTitle('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2 sm:flex-row">
      <label htmlFor="new-project-title" className="sr-only">
        New project
      </label>
      <input
        id="new-project-title"
        value={newListTitle}
        onChange={(e) => setNewListTitle(e.target.value)}
        disabled={submitting}
        placeholder="New project name"
        className="h-11 w-full min-w-0 flex-1 rounded-[14px] border border-line bg-white/85 px-3.5 text-sm font-medium text-ink placeholder:text-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={submitting || !newListTitle.trim()}
        className="pressable flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(23,21,31,0.8)] hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-40"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
        </svg>
        {submitting ? 'Adding...' : 'Add project'}
      </button>
    </form>
  );
}
