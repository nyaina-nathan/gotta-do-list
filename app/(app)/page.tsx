'use client';

import { useState } from 'react';
import type { Filter } from '@/hooks/useTasks';
import { useTasks } from '@/hooks/useTasks';
import { useProjectsContext } from '@/hooks/useProjectsContext';
import { useTaskModal } from '@/hooks/useTaskModal';
import TaskBoard from '@/components/TaskBoard';
import TaskModal from '@/components/TaskModal';

const HOME_TASKS_PER_PAGE = 20;

export default function HomePage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');

  const { projects } = useProjectsContext();
  const { tasks, meta, loading, error: taskError, toggleTask, deleteTask } = useTasks({
    page,
    filter,
    selectedProjectId: null,
    refreshKey,
    perPage: HOME_TASKS_PER_PAGE,
  });

  const modal = useTaskModal();

  const displayError = taskError || error;

  function handleFilterChange(newFilter: Filter) {
    setFilter(newFilter);
    setPage(1);
  }

  async function handleTaskDelete(taskId: string) {
    if (!window.confirm('Delete this task?')) return;
    setError('');
    const ok = await deleteTask(taskId);
    if (!ok) {
      setError('Failed to delete task');
      setRefreshKey((k) => k + 1);
    }
  }

  function handleModalSuccess() {
    setRefreshKey((k) => k + 1);
  }

  function handleModalOpenCreate() {
    modal.openCreate(null);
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
        title="Tasks"
        subtitle="Grouped by deadline"
        groupByDate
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
    </>
  );
}
