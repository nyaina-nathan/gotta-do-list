'use client';

import { useCallback, useMemo, useState } from 'react';
import { useListsContext } from '@/hooks/useListsContext';
import CreateListForm from '@/components/CreateListForm';
import ProjectCard from '@/components/ProjectCard';

const GRID_CLASS = 'grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3 wide:grid-cols-4!';

export default function ProjectsPage() {
  const { lists, listsLoading, createList, renameList, deleteList, setFavorite } = useListsContext();
  const [error, setError] = useState('');

  const sortedLists = useMemo(
    () =>
      [...lists].sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return a.title.localeCompare(b.title);
      }),
    [lists]
  );

  const handleCreate = useCallback(async (title: string) => {
    setError('');
    const ok = await createList(title);
    if (!ok) {
      setError('Failed to create project. A project with this name may already exist.');
    }
    return ok;
  }, [createList]);

  const handleRename = useCallback(async (id: string, title: string) => {
    setError('');
    const ok = await renameList(id, title);
    if (!ok) {
      setError('Failed to rename project. A project with this name may already exist.');
    }
    return ok;
  }, [renameList]);

  const handleDelete = useCallback(async (id: string) => {
    if (!window.confirm('Delete this project? Its tasks will be kept and moved to Home.')) return;
    setError('');
    const ok = await deleteList(id);
    if (!ok) setError('Failed to delete project');
  }, [deleteList]);

  const handleToggleFavorite = useCallback(async (id: string, isFavorite: boolean) => {
    setError('');
    const result = await setFavorite(id, isFavorite);
    if (!result.ok) {
      setError(result.error ?? 'Failed to update favorite');
    }
    return result.ok;
  }, [setFavorite]);

  return (
    <main className="flex min-h-0 flex-col px-3 pb-3 sm:px-5 sm:pb-5 md:col-start-2 md:row-start-2 md:overflow-y-auto md:pt-0 lg:px-6 lg:pb-6">
      <section
        aria-labelledby="projects-heading"
        className="flex min-h-0 flex-1 flex-col rounded-[28px] border border-white/90 bg-panel p-3 shadow-panel sm:p-5 lg:p-6"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-1 pb-4 sm:px-2 lg:pb-5">
          <div className="min-w-0 flex-1 basis-32">
            <h2
              id="projects-heading"
              className="text-[22px] font-bold tracking-[-0.04em] text-ink sm:text-[26px]"
            >
              Projects
            </h2>
            <p className="mt-0.5 truncate text-xs font-medium text-muted">
              {listsLoading
                ? 'Loading projects...'
                : `${lists.length} ${lists.length === 1 ? 'project' : 'projects'}`}
            </p>
          </div>

          <div className="w-full lg:w-[420px]">
            <CreateListForm onCreate={handleCreate} />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-1 mb-4 flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger sm:mx-2"
          >
            <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" d="M12 7.5v5M12 16.2v.1" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col rounded-[22px] border border-line/80 bg-canvas/65 p-3 sm:p-4">
          <div className="flex items-center gap-2 px-1 pb-1 pt-1 sm:px-2">
            <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
            <h3 className="text-[13px] font-bold tracking-[-0.01em] text-ink">Your projects</h3>
          </div>

          <div className="flex flex-1 flex-col pt-2">
            {listsLoading ? (
              <div className={GRID_CLASS} aria-busy="true">
                <span className="sr-only">Loading projects</span>
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-[132px] animate-pulse rounded-[22px] border border-white/70 bg-white/65 motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : lists.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-14 text-center sm:py-20">
                <span
                  className="mb-4 flex h-14 w-14 items-center justify-center rounded-[20px] bg-accent-soft text-accent-strong"
                  aria-hidden="true"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 7.5A2.5 2.5 0 016 5h3.2l1.8 2h7A2.5 2.5 0 0120.5 9.5v7A2.5 2.5 0 0118 19H6a2.5 2.5 0 01-2.5-2.5v-9z" />
                  </svg>
                </span>
                <p className="text-lg font-bold tracking-[-0.02em] text-ink">No projects yet</p>
                <p className="mt-1.5 max-w-xs text-sm font-medium text-muted">
                  Create your first project above to start organising your tasks.
                </p>
              </div>
            ) : (
              <div className={GRID_CLASS}>
                {sortedLists.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onRename={handleRename}
                    onDelete={handleDelete}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
