'use client';

import { useState } from 'react';
import type { TaskDto, TaskListMeta } from '@/types/task.types';
import { groupTasksByDate } from '@/lib/group-tasks-by-date';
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

export default function TaskDateGroups({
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
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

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

  const groups = groupTasksByDate(tasks);

  function toggleGroup(key: string) {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <>
      <div className="space-y-5">
        {groups.map((group) => {
          const isCollapsed = collapsed[group.key] ?? false;
          const headingId = `task-group-${group.key}-heading`;
          const panelId = `task-group-${group.key}-panel`;

          return (
            <section key={group.key} aria-labelledby={headingId}>
              <h3 id={headingId} className="m-0">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={!isCollapsed}
                  aria-controls={panelId}
                  className="pressable flex w-full items-center gap-2.5 rounded-[16px] px-1 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      group.isOverdue ? 'bg-danger' : 'bg-accent'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-sm font-bold tracking-[-0.01em] ${
                      group.isOverdue ? 'text-danger' : 'text-ink'
                    }`}
                  >
                    {group.label}
                  </span>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-muted">
                    {group.tasks.length}
                  </span>
                  <svg
                    className={`ml-auto h-4 w-4 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none ${
                      isCollapsed ? '-rotate-90' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                  </svg>
                </button>
              </h3>

              {!isCollapsed && (
                <div id={panelId} className={`mt-2 ${GRID_CLASS}`}>
                  {group.tasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      onToggle={onToggle}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <TaskPagination page={page} totalPage={meta.totalPage} onPageChange={onPageChange} />
    </>
  );
}
