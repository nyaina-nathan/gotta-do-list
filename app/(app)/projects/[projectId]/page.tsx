'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { Filter } from '@/hooks/useTasks';
import { useTasks } from '@/hooks/useTasks';
import { useProjectsContext } from '@/hooks/useProjectsContext';
import { useTaskModal } from '@/hooks/useTaskModal';
import TaskBoard from '@/components/TaskBoard';
import TaskModal from '@/components/TaskModal';
import ProjectActions from '@/components/ProjectActions';
import ConfirmDialog from '@/components/ConfirmDialog';
import RenameProjectModal from '@/components/RenameProjectModal';

export default function ProjectPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const router = useRouter();

  const { projects, projectsLoading, renameProject, deleteProject } = useProjectsContext();
  const project = projects.find((project) => project.id === projectId);

  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { tasks, meta, loading, error: taskError, toggleTask, deleteTask } = useTasks({
    page,
    filter,
    selectedProjectId: projectId,
    refreshKey,
  });

  const modal = useTaskModal();

  const displayError = taskError || error;

  function handleFilterChange(newFilter: Filter) {
    setFilter(newFilter);
    setPage(1);
  }

  const handleConfirmDelete = useCallback(async () => {
    if (!project) return false;
    setError('');
    const ok = await deleteProject(project.id);
    if (ok) router.push('/');
    return ok;
  }, [deleteProject, project, router]);

  async function handleTaskDelete(taskId: string) {
    if (!window.confirm('Delete this task?')) return;
    setError('');
    const ok = await deleteTask(taskId);
    if (!ok) setRefreshKey((k) => k + 1);
  }

  function handleModalSuccess() {
    setRefreshKey((k) => k + 1);
  }

  function handleModalOpenCreate() {
    modal.openCreate(projectId);
  }

  if (projectsLoading) {
    return (
      <main className="flex min-h-0 flex-col px-3 pb-3 sm:px-5 sm:pb-5 md:col-start-2 md:row-start-2 md:overflow-y-auto md:pt-0 lg:px-6 lg:pb-6">
        <section
          aria-busy="true"
          className="flex min-h-0 flex-1 flex-col rounded-[28px] border border-white/90 bg-panel p-5 shadow-panel"
        >
          <span className="sr-only">Loading project</span>
          <div className="h-9 w-48 animate-pulse rounded-[14px] bg-canvas motion-reduce:animate-none" aria-hidden="true" />
        </section>
      </main>
    );
  }

  if (!project) {
    return (
      <main className="flex min-h-0 flex-col px-3 pb-3 sm:px-5 sm:pb-5 md:col-start-2 md:row-start-2 md:overflow-y-auto md:pt-0 lg:px-6 lg:pb-6">
        <section className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-[28px] border border-white/90 bg-panel p-8 text-center shadow-panel">
          <p className="text-lg font-bold tracking-[-0.02em] text-ink">Project not found</p>
          <p className="mt-1.5 max-w-xs text-sm font-medium text-muted">
            This project may have been deleted or does not exist.
          </p>
          <Link
            href="/"
            className="pressable mt-6 flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(23,21,31,0.8)] hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            Back to home
          </Link>
        </section>
      </main>
    );
  }

  return (
    <>
      <TaskBoard
        tasks={tasks}
        meta={meta}
        loading={loading}
        error={displayError}
        filter={filter}
        page={page}
        title={project.title}
        subtitle={`${meta.total} ${meta.total === 1 ? 'task' : 'tasks'}`}
        titleActions={
          <ProjectActions
            onRename={() => setRenaming(true)}
            onDelete={() => setDeleting(true)}
          />
        }
        onFilterChange={handleFilterChange}
        onToggle={toggleTask}
        onEdit={modal.openEdit}
        onDelete={handleTaskDelete}
        onCreateTask={handleModalOpenCreate}
        onPageChange={setPage}
      />

      {modal.modalMode && (
        <TaskModal
          mode={modal.modalMode}
          editTaskId={modal.editTaskId}
          formData={modal.formData}
          formError={modal.formError}
          formLoading={modal.formLoading}
          projects={projects}
          onFieldChange={modal.updateField}
          onSuccess={handleModalSuccess}
          onClose={modal.close}
          onError={modal.setError}
          onLoadingChange={modal.setLoading}
        />
      )}

      {renaming && (
        <RenameProjectModal
          key={project.id}
          project={project}
          onRename={renameProject}
          onClose={() => setRenaming(false)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete project?"
          message={
            <>
              Delete <span className="font-bold text-ink">{project.title}</span>? Its tasks will
              be kept and moved to Home.
            </>
          }
          confirmLabel="Delete project"
          loadingLabel="Deleting..."
          errorMessage="Failed to delete project"
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
