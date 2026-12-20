'use client';

type Props = {
  onMenuToggle?: () => void;
};

export default function TaskHeader({ onMenuToggle }: Props) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-4 sm:px-6 md:col-start-2 md:row-start-1 lg:px-8 lg:pb-4 lg:pt-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label="Open navigation"
          className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/75 text-ink-soft shadow-card hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas md:hidden"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>

        <div className="min-w-0">
          <p className="hidden text-xs font-medium text-muted sm:block">Welcome</p>
          <h1 className="truncate text-xl font-bold tracking-[-0.035em] text-ink sm:text-2xl">
            Gotta-do list
          </h1>
        </div>
      </div>
    </header>
  );
}
