'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { Filter } from '@/hooks/useTasks';
import { useTasks } from '@/hooks/useTasks';
import { useLists } from '@/hooks/useLists';
import { useTaskModal } from '@/hooks/useTaskModal';
import TaskHeader from '@/components/TaskHeader';
import ListSidebar from '@/components/ListSidebar';
import TaskBoard from '@/components/TaskBoard';
import TaskModal from '@/components/TaskModal';

export default function Home() {
  const router = useRouter();

  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { tasks, meta, loading, error: taskError, toggleTask, deleteTask } = useTasks({
    page,
    filter,
    selectedListId,
    refreshKey,
  });

  const { lists, listsLoading, createList, renameList, deleteList } = useLists(refreshKey);

  const modal = useTaskModal();

  const displayError = taskError || error;
  const selectedList = lists.find((list) => list.id === selectedListId);
  const viewLabel =
    selectedListId === null
      ? 'All lists'
      : selectedListId === 'none'
        ? 'No list tasks'
        : selectedList?.title ?? 'Selected list';

  function selectList(id: string | null) {
    setSelectedListId(id);
    setPage(1);
  }

  function handleFilterChange(newFilter: Filter) {
    setFilter(newFilter);
    setPage(1);
  }

  const handleListCreate = useCallback(async (title: string) => {
    const ok = await createList(title);
    if (ok) {
      setRefreshKey((k) => k + 1);
      return true;
    }
    return false;
  }, [createList]);

  const handleListRename = useCallback(async (id: string, title: string) => {
    const ok = await renameList(id, title);
    if (!ok) setError('Failed to rename list');
    return ok;
  }, [renameList]);

  const handleListDelete = useCallback(async (listId: string) => {
    const ok = await deleteList(listId);
    if (ok) {
      setSelectedListId((prev) => (prev === listId ? null : prev));
      setRefreshKey((k) => k + 1);
    } else {
      setError('Failed to delete list');
    }
  }, [deleteList]);

  async function handleTaskDelete(taskId: string) {
    if (!window.confirm('Delete this task?')) return;
    const ok = await deleteTask(taskId);
    if (!ok) setRefreshKey((k) => k + 1);
  }

  function handleModalSuccess() {
    setRefreshKey((k) => k + 1);
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      router.push('/login');
    }
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink md:grid md:h-dvh md:grid-cols-[248px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:overflow-hidden">
      <TaskHeader
        onLogout={handleLogout}
        onMenuToggle={() => setSidebarOpen(true)}
      />

      <ListSidebar
        lists={lists}
        listsLoading={listsLoading}
        selectedListId={selectedListId}
        error={displayError}
        isOpen={sidebarOpen}
        onSelectList={selectList}
        onClose={() => setSidebarOpen(false)}
        onCreateList={handleListCreate}
        onRenameList={handleListRename}
        onDeleteList={handleListDelete}
      />

      <TaskBoard
        tasks={tasks}
        meta={meta}
        loading={loading}
        error={displayError}
        filter={filter}
        page={page}
        viewLabel={viewLabel}
        onFilterChange={handleFilterChange}
        onToggle={toggleTask}
        onEdit={modal.openEdit}
        onDelete={handleTaskDelete}
        onCreateTask={() => modal.openCreate(selectedListId)}
        onPageChange={setPage}
      />

      {modal.modalMode && (
        <TaskModal
          mode={modal.modalMode}
          editTaskId={modal.editTaskId}
          formData={modal.formData}
          formError={modal.formError}
          formLoading={modal.formLoading}
          lists={lists}
          onFieldChange={modal.updateField}
          onSuccess={handleModalSuccess}
          onClose={modal.close}
          onError={modal.setError}
          onLoadingChange={modal.setLoading}
        />
      )}
    </div>
  );
}
