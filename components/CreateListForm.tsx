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
    <form onSubmit={handleSubmit} className="mt-3 pt-3 border-t-2 border-primary/10">
      <input
        value={newListTitle}
        onChange={(e) => setNewListTitle(e.target.value)}
        placeholder="+ New list"
        className="w-full px-3 py-2 text-sm border-2 border-primary rounded text-text bg-white
          focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-colors"
      />
    </form>
  );
}
