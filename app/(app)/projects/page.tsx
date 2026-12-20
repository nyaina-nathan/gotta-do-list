'use client';

import { useCallback, useMemo, useState } from 'react';
import type { ProjectDto } from '@/types/project.types';
import { useProjectsContext } from '@/hooks/useProjectsContext';
import ProjectCard from '@/components/ProjectCard';
import AddProjectModal from '@/components/AddProjectModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import RenameProjectModal from '@/components/RenameProjectModal';

const GRID_CLASS = 'grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3 wide:grid-cols-4!';

export default function ProjectsPage() {
  const { projects, projectsLoading, createProject, renameProject, deleteProject, setFavorite } = useProjectsContext();
  const [error, setError] = useState('');
  const [addingProject, setAddingProject] = useState(false);
  const [renamingProject, setRenamingProject] = useState<ProjectDto | null>(null);
  const [deletingProject, setDeletingProject] = useState<ProjectDto | null>(null);

  const sortedProjects = useMemo(
    () =>
      [...projects].sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return a.title.localeCompare(b.title);
      }),
    [projects]
  );

  const handleConfirmCreate = useCallback(async (title: string) => {
    setError('');
    return createProject(title);
  }, [createProject]);

  const handleConfirmRename = useCallback(async (id: string, title: string) => {
    setError('');
    return renameProject(id, title);
  }, [renameProject]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingProject) return false;
    setError('');
    return deleteProject(deletingProject.id);
  }, [deleteProject, deletingProject]);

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
              {projectsLoading
                ? 'Loading projects...'
                : `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAddingProject(true)}
            className="pressable flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(23,21,31,0.8)] hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
            Add project
          </button>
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
            {projectsLoading ? (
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
            ) : projects.length === 0 ? (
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
                {sortedProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onRename={() => setRenamingProject(project)}
                    onDelete={() => setDeletingProject(project)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {addingProject && (
        <AddProjectModal
          onCreate={handleConfirmCreate}
          onClose={() => setAddingProject(false)}
        />
      )}

      {renamingProject && (
        <RenameProjectModal
          key={renamingProject.id}
          project={renamingProject}
          onRename={handleConfirmRename}
          onClose={() => setRenamingProject(null)}
        />
      )}

      {deletingProject && (
        <ConfirmDialog
          title="Delete project?"
          message={
            <>
              Delete <span className="font-bold text-ink">{deletingProject.title}</span>? Its tasks
              will be kept and moved to Home.
            </>
          }
          confirmLabel="Delete project"
          loadingLabel="Deleting..."
          errorMessage="Failed to delete project"
          onConfirm={handleConfirmDelete}
          onClose={() => setDeletingProject(null)}
        />
      )}
    </main>
  );
}
