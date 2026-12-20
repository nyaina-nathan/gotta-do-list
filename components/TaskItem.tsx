'use client';

import type { TaskDto } from '@/types/task.types';
import { formatTaskDate, isOverdue } from '@/lib/task-date';
import { getTaskTone } from '@/lib/task-tone';

type Props = {
  task: TaskDto;
  onToggle: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (id: string) => void;
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }: Props) {
  const overdue = isOverdue(task);
  const toneClass = getTaskTone(task.id);

  return (
    <article
      className={`task-card flex h-full min-w-0 flex-col rounded-[22px] border border-white/70 p-4 shadow-card sm:p-5 ${toneClass}`}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={() => onToggle(task)}
          aria-label={task.is_done ? 'Mark as incomplete' : 'Mark as complete'}
          className={`pressable relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 after:absolute after:-inset-2.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong focus-visible:ring-offset-2 focus-visible:ring-offset-white ${
            task.is_done
              ? 'border-ink bg-ink text-white'
              : 'border-ink/25 bg-white/50 text-transparent hover:border-ink/60 hover:bg-white/80'
          }`}
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          {task.project_title && (
            <span className="inline-flex max-w-full items-center rounded-full bg-white/60 px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
              <span className="truncate">{task.project_title}</span>
            </span>
          )}
        </div>

        <div className="-mr-1 -mt-1 flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="pressable flex h-8 w-8 items-center justify-center rounded-full text-ink-soft/70 hover:bg-white/65 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            aria-label="Edit task"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="pressable flex h-8 w-8 items-center justify-center rounded-full text-ink-soft/70 hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
            aria-label="Delete task"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      <h4
        className={`mt-3.5 break-words text-[15px] font-bold leading-snug tracking-[-0.015em] ${
          task.is_done ? 'text-ink-soft line-through decoration-ink/50' : 'text-ink'
        }`}
      >
        {task.title}
      </h4>

      <div className="mt-auto pt-4">
        <p
          className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium ${
            overdue ? 'font-semibold text-danger' : 'text-muted'
          }`}
        >
          {overdue ? (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
          ) : (
            <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9} aria-hidden="true">
              <rect x="4" y="5.5" width="16" height="14" rx="3" />
              <path strokeLinecap="round" d="M8 3.5v4M16 3.5v4M4 10h16" />
            </svg>
          )}
          <span>{formatTaskDate(task.deadline)}</span>
          {overdue && <span>Overdue</span>}
        </p>
      </div>
    </article>
  );
}
