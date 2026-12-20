'use client';

import type { Filter } from '@/hooks/useTasks';

type Props = {
  filter: Filter;
  onChange: (f: Filter) => void;
};

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Done' },
];

export default function FilterTabs({ filter, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Filter tasks"
      className="flex w-full rounded-full border border-line bg-white/85 p-1 shadow-card lg:w-auto"
    >
      {OPTIONS.map((opt) => {
        const isActive = filter === opt.value;

        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={isActive}
            className={`pressable flex-1 rounded-full px-4 py-2 text-[13px] font-semibold tracking-[-0.005em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel lg:flex-none ${
              isActive
                ? 'bg-ink text-white shadow-sm'
                : 'text-muted hover:bg-canvas hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
