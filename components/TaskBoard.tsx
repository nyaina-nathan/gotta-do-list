'use client';

import type { ReactNode } from 'react';
import type { TaskDto, TaskListMeta } from '@/types/task.types';
import type { Filter } from '@/hooks/useTasks';
import FilterTabs from './FilterTabs';
import TaskList from './TaskList';
import TaskDateGroups from './TaskDateGroups';

type Props = {
  tasks: TaskDto[];
  meta: TaskListMeta;
  loading: boolean;
  error: string;
  filter: Filter;
  page: number;
  title: string;
  subtitle?: string;
  titleActions?: ReactNode;
  groupByDate?: boolean;
  onFilterChange: (f: Filter) => void;
  onToggle: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (id: string) => void;
  onCreateTask: () => void;
  onPageChange: (page: number) => void;
};

const LANE_META: Record<Filter, { title: string; dot: string }> = {
  all: { title: 'All tasks', dot: 'bg-accent' },
  active: { title: 'Active tasks', dot: 'bg-[#c47b2b]' },
  done: { title: 'Done tasks', dot: 'bg-success' },
};

export default function TaskBoard({
  tasks,
  meta,
  loading,
  error,
  filter,
  page,
  title,
  subtitle,
  titleActions,
  groupByDate = false,
  onFilterChange,
  onToggle,
  onEdit,
  onDelete,
  onCreateTask,
  onPageChange,
}: Props) {
  const lane = LANE_META[filter];

  return (
    <main className="flex min-h-0 flex-col px-3 pb-3 sm:px-5 sm:pb-5 md:col-start-2 md:row-start-2 md:overflow-y-auto md:pt-0 lg:px-6 lg:pb-6">
      <section
        aria-labelledby="tasks-heading"
        className="flex min-h-0 flex-1 flex-col rounded-[28px] border border-white/90 bg-panel p-3 shadow-panel sm:p-5 lg:p-6"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-1 pb-4 sm:px-2 lg:pb-5">
          <div className="min-w-0 flex-1 basis-32">
            <div className="flex min-w-0 items-center gap-2">
              <h2
                id="tasks-heading"
                className="min-w-0 break-words text-[22px] font-bold tracking-[-0.04em] text-ink sm:text-[26px]"
              >
                {title}
              </h2>
              {titleActions}
            </div>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs font-medium text-muted">{subtitle}</p>
            )}
          </div>

          <button
            type="button"
            onClick={onCreateTask}
            className="pressable order-2 flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(23,21,31,0.8)] hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel lg:order-3"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
            New task
          </button>

          <div className="order-3 w-full lg:order-2 lg:w-auto">
            <FilterTabs filter={filter} onChange={onFilterChange} />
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

        <div className="flex min-h-0 flex-1 flex-col rounded-[22px] border border-line/80 bg-canvas/65">
          <div className="flex items-center gap-2 px-4 pb-1 pt-4 sm:px-5">
            <span className={`h-2 w-2 rounded-full ${lane.dot}`} aria-hidden="true" />
            <h3 className="text-[13px] font-bold tracking-[-0.01em] text-ink">{lane.title}</h3>
          </div>

          <div className="flex flex-1 flex-col p-3 sm:p-4">
            {groupByDate ? (
              <TaskDateGroups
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
            ) : (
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
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
