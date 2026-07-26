'use client';

import type { TaskDto } from '@/types/task.types';
import { formatTaskDate, isOverdue } from '@/lib/task-date';

type Props = {
  task: TaskDto;
  onToggle: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (id: string) => void;
};

export default function TaskItem({ task, onToggle, onEdit, onDelete }: Props) {
  const overdue = isOverdue(task);

  return (
    <div
      className={`flex items-center gap-3 bg-white border-2 rounded p-3 transition-colors ${
        task.is_done ? 'border-primary/30' : 'border-primary'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        className={`w-6 h-6 border-2 rounded flex-shrink-0 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
          task.is_done
            ? 'bg-secondary border-secondary'
            : 'border-primary hover:border-secondary'
        }`}
        aria-label={task.is_done ? 'Mark as incomplete' : 'Mark as complete'}
      >
        {task.is_done && (
          <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <p
          className={`font-semibold truncate ${
            task.is_done ? 'line-through text-text/50' : 'text-primary'
          }`}
        >
          {task.title}
        </p>
        <div className="flex items-center gap-2">
          <p
            className={`text-xs ${
              overdue ? 'text-danger font-semibold' : 'text-text/60'
            }`}
          >
            {overdue && '🔴 '}
            {formatTaskDate(task.deadline)}
          </p>
          {task.list_title && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold truncate max-w-[10rem]">
              {task.list_title}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onEdit(task)}
        className="text-text/50 hover:text-secondary transition-colors p-1 focus-visible:outline-none focus-visible:text-secondary"
        aria-label="Edit task"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => onDelete(task.id)}
        className="text-text/50 hover:text-danger transition-colors p-1 focus-visible:outline-none focus-visible:text-danger"
        aria-label="Delete task"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
