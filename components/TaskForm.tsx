'use client';

import type { FormEvent } from 'react';
import type { ProjectDto } from '@/types/project.types';
import type { FormData } from '@/hooks/useTaskModal';

type Props = {
  mode: 'create' | 'edit';
  formData: FormData;
  formError: string;
  formLoading: boolean;
  projects: ProjectDto[];
  onFieldChange: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
};

const FIELD_CLASS =
  'h-11 w-full rounded-[14px] border border-line bg-canvas/70 px-3.5 text-sm font-medium text-ink placeholder:text-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-accent focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:opacity-50';

const LABEL_CLASS = 'mb-1.5 block text-xs font-semibold text-ink-soft';

export default function TaskForm({
  mode,
  formData,
  formError,
  formLoading,
  projects,
  onFieldChange,
  onSubmit,
  onCancel,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
        >
          <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 7.5v5M12 16.2v.1" />
          </svg>
          <span>{formError}</span>
        </div>
      )}

      <div>
        <label htmlFor="task-title" className={LABEL_CLASS}>
          Title
        </label>
        <input
          id="task-title"
          type="text"
          value={formData.title}
          onChange={(e) => onFieldChange('title', e.target.value)}
          disabled={formLoading}
          autoFocus
          className={FIELD_CLASS}
          placeholder="What needs to be done?"
        />
      </div>

      <div>
        <label htmlFor="task-deadline" className={LABEL_CLASS}>
          Deadline
        </label>
        <input
          id="task-deadline"
          type="datetime-local"
          value={formData.deadline}
          onChange={(e) => onFieldChange('deadline', e.target.value)}
          disabled={formLoading}
          className={FIELD_CLASS}
        />
      </div>

      <div>
        <label htmlFor="task-project" className={LABEL_CLASS}>
          Project
        </label>
        <select
          id="task-project"
          value={formData.id_project}
          onChange={(e) => onFieldChange('id_project', e.target.value)}
          disabled={formLoading}
          className={FIELD_CLASS}
        >
          <option value="">No project</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={formLoading}
          className="pressable h-11 flex-1 rounded-full border border-line bg-white text-sm font-semibold text-ink-soft hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={formLoading}
          className="pressable flex h-11 flex-1 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white hover:bg-[#2b2738] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel disabled:cursor-not-allowed disabled:opacity-50"
        >
          {formLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white motion-reduce:animate-none" />
              Saving...
            </span>
          ) : (
            mode === 'create' ? 'Create' : 'Save'
          )}
        </button>
      </div>
    </form>
  );
}
