'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import type { ProjectDto } from '@/types/project.types';
import type { UserDto } from '@/types/auth.types';
import ProjectSidebarItem from './ProjectSidebarItem';

type Props = {
  projects: ProjectDto[];
  projectsLoading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  user: UserDto | null;
  userLoading: boolean;
};

export default function ProjectSidebar({
  projects,
  projectsLoading,
  isOpen,
  onClose,
  onLogout,
  user,
  userLoading,
}: Props) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isProjects = pathname === '/projects';
  const favoriteProjects = projects.filter((project) => project.isFavorite);
  const userInitial = user?.username.trim().charAt(0).toUpperCase() || '?';

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-ink/25 backdrop-blur-[2px] transition-opacity duration-200 md:hidden ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(19rem,calc(100vw-2.5rem))] flex-col bg-sidebar px-4 pb-4 pt-4 transition-[transform,visibility] duration-300 ease-drawer motion-reduce:transition-none sm:px-5 sm:pb-5 sm:pt-5 md:static md:col-start-1 md:row-span-2 md:row-start-1 md:z-auto md:visible md:w-auto md:translate-x-0 md:border-r md:border-white/70 md:transition-none ${
          isOpen ? 'visible translate-x-0 shadow-dialog' : 'invisible -translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-accent text-white shadow-[0_10px_20px_-10px_rgba(109,74,255,0.9)]"
              aria-hidden="true"
            >
              <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.2 4.2L19 7" />
              </svg>
            </span>
            <span className="text-[17px] font-extrabold lowercase tracking-[-0.04em] text-ink">
              gotta-do
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="pressable flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-white/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex min-h-0 flex-1 flex-col">
          <Link
            href="/"
            onClick={onClose}
            aria-current={isHome ? 'page' : undefined}
            className={`pressable flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isHome
                ? 'bg-white text-ink shadow-pill'
                : 'text-ink-soft hover:bg-white/60 hover:text-ink'
            }`}
          >
            <svg
              className={`h-[18px] w-[18px] shrink-0 ${isHome ? 'text-accent-strong' : 'text-muted'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 19v-8.5z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 20.5V14h5v6.5" />
            </svg>
            <span className="truncate">Home</span>
          </Link>

          <Link
            href="/projects"
            onClick={onClose}
            aria-current={isProjects ? 'page' : undefined}
            className={`pressable mt-1 flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isProjects
                ? 'bg-white text-ink shadow-pill'
                : 'text-ink-soft hover:bg-white/60 hover:text-ink'
            }`}
          >
            <svg
              className={`h-[18px] w-[18px] shrink-0 ${isProjects ? 'text-accent-strong' : 'text-muted'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 7.5A2.5 2.5 0 016 5h3.2l1.8 2h7A2.5 2.5 0 0120.5 9.5v7A2.5 2.5 0 0118 19H6a2.5 2.5 0 01-2.5-2.5v-9z" />
            </svg>
            <span className="truncate">Projects</span>
          </Link>

          <div className="-mr-1 mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="space-y-1">
              {projectsLoading ? (
                <div className="space-y-2 px-1" aria-hidden="true">
                  <div className="h-9 animate-pulse rounded-[14px] bg-white/65 motion-reduce:animate-none" />
                  <div className="h-9 w-4/5 animate-pulse rounded-[14px] bg-white/50 motion-reduce:animate-none" />
                </div>
              ) : favoriteProjects.length === 0 ? (
                <p className="px-3 py-2 text-xs font-medium text-muted">No pinned projects</p>
              ) : (
                favoriteProjects.map((project) => (
                  <ProjectSidebarItem
                    key={project.id}
                    project={project}
                    isSelected={pathname === `/projects/${project.id}`}
                    onNavigate={onClose}
                  />
                ))
              )}
            </div>
          </div>
        </nav>

        <div className="mt-4 border-t border-line-strong/70 pt-4">
          {userLoading ? (
            <div
              role="status"
              aria-label="Loading account"
              className="mb-2 flex items-center gap-2.5 px-1 py-1"
            >
              <span className="sr-only">Loading account</span>
              <span
                className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-white/65 motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 space-y-1.5" aria-hidden="true">
                <span className="block h-3 w-1/2 animate-pulse rounded-full bg-white/65 motion-reduce:animate-none" />
                <span className="block h-2.5 w-4/5 animate-pulse rounded-full bg-white/50 motion-reduce:animate-none" />
              </span>
            </div>
          ) : user ? (
            <div className="mb-2 flex items-center gap-2.5 px-1 py-1">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-extrabold text-accent-strong shadow-pill"
                aria-hidden="true"
              >
                {userInitial}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink" title={user.username}>
                  {user.username}
                </p>
                <p className="truncate text-xs font-medium text-muted" title={user.email}>
                  {user.email}
                </p>
              </div>
            </div>
          ) : null}
          <button
            type="button"
            onClick={onLogout}
            className="pressable group flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-sm font-semibold text-ink-soft hover:bg-white/60 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg className="h-[18px] w-[18px] shrink-0 text-muted transition-colors group-hover:text-danger" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 17l5-5-5-5M15 12H3" />
            </svg>
            <span className="truncate">Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
