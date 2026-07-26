'use client';

type Props = {
  page: number;
  totalPage: number;
  onPageChange: (page: number) => void;
};

export default function TaskPagination({ page, totalPage, onPageChange }: Props) {
  if (totalPage <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-4 mt-6">
      <button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className="px-4 py-2 border-2 border-primary rounded font-bold text-sm text-primary hover:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      >
        ← PREV
      </button>
      <span className="text-sm text-text font-semibold">
        Page {page} of {totalPage}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(Math.min(totalPage, page + 1))}
        disabled={page >= totalPage}
        className="px-4 py-2 border-2 border-primary rounded font-bold text-sm text-primary hover:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
      >
        NEXT →
      </button>
    </div>
  );
}
