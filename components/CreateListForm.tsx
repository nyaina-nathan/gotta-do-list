'use client';

import { useState, type FormEvent } from 'react';

type Props = {
  onCreate: (title: string) => Promise<boolean>;
};

export default function CreateListForm({ onCreate }: Props) {
  const [newListTitle, setNewListTitle] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const title = newListTitle.trim();
    if (!title) return;
    const ok = await onCreate(title);
    if (ok) setNewListTitle('');
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-line-strong/70 pt-4">
      <label htmlFor="new-list-title" className="sr-only">
        New project
      </label>
      <input
        id="new-list-title"
        value={newListTitle}
        onChange={(e) => setNewListTitle(e.target.value)}
        placeholder="+ New project"
        className="h-10 w-full rounded-[14px] border border-white/80 bg-white/65 px-3.5 text-sm font-medium text-ink placeholder:text-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-accent focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent/20"
      />
    </form>
  );
}
