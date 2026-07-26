'use client';

import type { FormEvent } from 'react';
import type { ListDto } from '@/types/list.types';
import type { FormData } from '@/hooks/useTaskModal';

import TaskForm from './TaskForm';

type Props = {
  mode: 'create' | 'edit';
  editTaskId: string | null;
  formData: FormData;
  formError: string;
  formLoading: boolean;
  lists: ListDto[];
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
    id_list: formData.id_list ? formData.id_list : null,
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
  const { mode, formData, formError, formLoading, lists, onFieldChange, onClose } = props;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white border-2 border-primary rounded-lg p-6 w-full max-w-md shadow-xl">
        <h2 className="font-display text-2xl text-primary mb-4">
          {mode === 'create' ? 'NEW TASK' : 'EDIT TASK'}
        </h2>

        <TaskForm
          mode={mode}
          formData={formData}
          formError={formError}
          formLoading={formLoading}
          lists={lists}
          onFieldChange={onFieldChange}
          onSubmit={(e) => submitTask(props, e)}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
