'use client';

type Props = {
  onLogout: () => void;
  onMenuToggle?: () => void;
};

export default function TaskHeader({ onLogout, onMenuToggle }: Props) {
  return (
    <header className="bg-primary text-white px-4 md:px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label="Open lists"
          className="md:hidden text-white/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="font-display text-2xl md:text-3xl tracking-wide">GOTTA-DO LIST</h1>
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="text-sm font-bold text-white/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
      >
        LOG OUT
      </button>
    </header>
  );
}
