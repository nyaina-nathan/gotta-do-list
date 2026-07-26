'use client';

import type { TaskDto, TaskListMeta } from '@/types/task.types';
import type { Filter } from '@/hooks/useTasks';
import FilterTabs from './FilterTabs';
import TaskList from './TaskList';

type Props = {
  tasks: TaskDto[];
  meta: TaskListMeta;
  loading: boolean;
  error: string;
  filter: Filter;
  page: number;
  onFilterChange: (f: Filter) => void;
  onToggle: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (id: string) => void;
  onCreateTask: () => void;
  onPageChange: (page: number) => void;
};

export default function TaskBoard({
  tasks,
  meta,
  loading,
  error,
  filter,
  page,
  onFilterChange,
  onToggle,
  onEdit,
  onDelete,
  onCreateTask,
  onPageChange,
}: Props) {
  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <FilterTabs filter={filter} onChange={onFilterChange} />
        <button
          type="button"
          onClick={onCreateTask}
          className="bg-secondary text-white font-bold text-sm px-4 py-2 rounded hover:brightness-110 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
        >
          + NEW TASK
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 text-danger text-sm p-3 rounded mb-4 border border-red-200">
          {error}
        </div>
      )}

      <TaskList
        tasks={tasks}
        meta={meta}
        loading={loading}
        page={page}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
        onCreateTask={onCreateTask}
        onPageChange={onPageChange}
      />
    </main>
  );
}
