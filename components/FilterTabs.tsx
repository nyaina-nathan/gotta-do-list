'use client';

import type { Filter } from '@/hooks/useTasks';

type Props = {
  filter: Filter;
  onChange: (f: Filter) => void;
};

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'ALL' },
  { value: 'active', label: 'ACTIVE' },
  { value: 'done', label: 'DONE' },
];

export default function FilterTabs({ filter, onChange }: Props) {
  return (
    <div className="flex border-2 border-primary rounded">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-4 py-2 text-sm font-bold tracking-wide transition-colors ${
            filter === opt.value
              ? 'bg-primary text-white'
              : 'bg-white text-primary hover:bg-gray-50'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
