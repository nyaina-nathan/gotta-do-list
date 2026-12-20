'use client';

import type { FormEvent } from 'react';
import type { ProjectDto } from '@/types/project.types';
import type { FormData } from '@/hooks/useTaskModal';

import TaskForm from './TaskForm';

type Props = {
  mode: 'create' | 'edit';
  editTaskId: string | null;
  formData: FormData;
  formError: string;
  formLoading: boolean;
  projects: ProjectDto[];
  onFieldChange: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
  onSuccess: () => void;
  onClose: () => void;
  onError: (msg: string) => void;
  onLoadingChange: (v: boolean) => void;
};

async function submitTask(props: {
  mode: 'create' | 'edit';
  editTaskId: string | null;
  formData: FormData;
  onSuccess: () => void;
  onClose: () => void;
  onError: (msg: string) => void;
  onLoadingChange: (v: boolean) => void;
}, e: FormEvent) {
  const { mode, editTaskId, formData, onSuccess, onClose, onError, onLoadingChange } = props;
  e.preventDefault();
  onError('');

  const title = formData.title.trim();
  const deadline = formData.deadline;

  if (!title) { onError('Title is required'); return; }
  if (!deadline) { onError('Deadline is required'); return; }

  const deadlineDate = new Date(deadline);
  if (isNaN(deadlineDate.getTime())) { onError('Invalid deadline'); return; }

  const body: Record<string, unknown> = {
    title,
    deadline: deadlineDate.toISOString(),
    id_project: formData.id_project ? formData.id_project : null,
  };

  onLoadingChange(true);
  try {
    const isEdit = mode === 'edit' && editTaskId;
    const endpoint = isEdit ? `/api/tasks/${editTaskId}` : '/api/tasks';
    const method = isEdit ? 'PATCH' : 'POST';

    const res = await fetch(endpoint, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || 'Something went wrong');
    }

    onSuccess();
    onClose();
  } catch (err) {
    onError(err instanceof Error ? err.message : 'Something went wrong');
  } finally {
    onLoadingChange(false);
  }
}

export default function TaskModal(props: Props) {
  const { mode, formData, formError, formLoading, projects, onFieldChange, onClose } = props;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/35 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
        className="modal-panel w-full max-w-md rounded-[28px] border border-white/80 bg-panel p-5 shadow-dialog sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2
            id="task-modal-title"
            className="text-xl font-bold tracking-[-0.035em] text-ink sm:text-2xl"
          >
            {mode === 'create' ? 'New task' : 'Edit task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="pressable -mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <TaskForm
          mode={mode}
          formData={formData}
          formError={formError}
          formLoading={formLoading}
          projects={projects}
          onFieldChange={onFieldChange}
          onSubmit={(e) => submitTask(props, e)}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
