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
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-white border-2 border-primary/20 rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return <TaskEmptyState onCreateTask={onCreateTask} />;
  }

  return (
    <>
      <div className="space-y-2">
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
