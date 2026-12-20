'use client';

type Props = {
  onCreateTask: () => void;
};

export default function TaskEmptyState({ onCreateTask }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-14 text-center sm:py-20">
      <span
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-accent-soft text-accent-strong"
        aria-hidden="true"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 6h11M8 12h11M8 18h7M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
        </svg>
      </span>
      <p className="text-lg font-bold tracking-[-0.02em] text-ink">No tasks yet</p>
      <p className="mb-6 mt-1.5 max-w-xs text-sm font-medium text-muted">
        Create your first task to get started
      </p>
      <button
        type="button"
        onClick={onCreateTask}
        className="pressable flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(23,21,31,0.8)] hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
        </svg>
        New task
      </button>
    </div>
  );
}
