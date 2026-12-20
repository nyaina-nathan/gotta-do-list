'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Props = {
  onLogout: () => void;
};

const ITEM_BASE =
  'pressable flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-[16px] px-2 py-2 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

export default function MobileBottomNav({ onLogout }: Props) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isProjects = pathname === '/projects' || pathname.startsWith('/projects/');

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-panel/95 px-3 pb-[calc(0.5rem_+_env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_32px_-24px_rgba(23,21,31,0.28)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch gap-1">
        <Link
          href="/"
          aria-current={isHome ? 'page' : undefined}
          className={`${ITEM_BASE} ${
            isHome ? 'bg-white text-ink shadow-pill' : 'text-ink-soft hover:bg-white/60 hover:text-ink'
          }`}
        >
          <svg
            className={`h-5 w-5 shrink-0 ${isHome ? 'text-accent-strong' : 'text-muted'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.9}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 19v-8.5z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 20.5V14h5v6.5" />
          </svg>
          <span>Home</span>
        </Link>

        <Link
          href="/projects"
          aria-current={isProjects ? 'page' : undefined}
          className={`${ITEM_BASE} ${
            isProjects ? 'bg-white text-ink shadow-pill' : 'text-ink-soft hover:bg-white/60 hover:text-ink'
          }`}
        >
          <svg
            className={`h-5 w-5 shrink-0 ${isProjects ? 'text-accent-strong' : 'text-muted'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.9}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 7.5A2.5 2.5 0 016 5h3.2l1.8 2h7A2.5 2.5 0 0120.5 9.5v7A2.5 2.5 0 0118 19H6a2.5 2.5 0 01-2.5-2.5v-9z" />
          </svg>
          <span>Projects</span>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className={`${ITEM_BASE} group text-ink-soft hover:bg-white/60 hover:text-danger`}
        >
          <svg
            className="h-5 w-5 shrink-0 text-muted transition-colors group-hover:text-danger"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.9}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3" />
          </svg>
          <span>Log out</span>
        </button>
      </div>
    </nav>
  );
}
