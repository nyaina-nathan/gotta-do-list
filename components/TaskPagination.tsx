'use client';

type Props = {
  page: number;
  totalPage: number;
  onPageChange: (page: number) => void;
};

const PAGE_BUTTON =
  'pressable flex h-9 items-center gap-1.5 rounded-full border border-line bg-white/85 px-3.5 text-xs font-semibold text-ink-soft shadow-card hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-40';

export default function TaskPagination({ page, totalPage, onPageChange }: Props) {
  if (totalPage <= 1) return null;

  return (
    <div className="mt-5 flex items-center justify-center gap-3 pt-1">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className={PAGE_BUTTON}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
        </svg>
        Prev
      </button>
      <span className="min-w-[88px] text-center text-xs font-semibold text-muted">
        Page {page} of {totalPage}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPage, page + 1))}
        disabled={page >= totalPage}
        className={PAGE_BUTTON}
      >
        Next
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
