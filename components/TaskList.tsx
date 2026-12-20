'use client';

import type { TaskDto } from '@/types/task.types';
import type { TaskListMeta } from '@/types/task.types';
import TaskItem from './TaskItem';
import TaskEmptyState from './TaskEmptyState';
import TaskPagination from './TaskPagination';

type Props = {
  tasks: TaskDto[];
  meta: TaskListMeta;
  loading: boolean;
  page: number;
  onToggle: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (id: string) => void;
  onCreateTask: () => void;
  onPageChange: (page: number) => void;
};

const GRID_CLASS = 'grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3 wide:grid-cols-4!';

export default function TaskList({
  tasks,
  meta,
  loading,
  page,
  onToggle,
  onEdit,
  onDelete,
  onCreateTask,
  onPageChange,
}: Props) {
  if (loading) {
    return (
      <div className={GRID_CLASS} aria-busy="true">
        <span className="sr-only">Loading tasks</span>
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-44 animate-pulse rounded-[22px] border border-white/70 bg-white/65 motion-reduce:animate-none"
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return <TaskEmptyState onCreateTask={onCreateTask} />;
  }

  return (
    <>
      <div className={GRID_CLASS}>
        {tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
      <TaskPagination page={page} totalPage={meta.totalPage} onPageChange={onPageChange} />
    </>
  );
}
