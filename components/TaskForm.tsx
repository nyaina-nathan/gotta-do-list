'use client';

import type { FormEvent } from 'react';
import type { ListDto } from '@/types/list.types';
import type { FormData } from '@/hooks/useTaskModal';

type Props = {
  mode: 'create' | 'edit';
  formData: FormData;
  formError: string;
  formLoading: boolean;
  lists: ListDto[];
  onFieldChange: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
};

export default function TaskForm({
  mode,
  formData,
  formError,
  formLoading,
  lists,
  onFieldChange,
  onSubmit,
  onCancel,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {formError && (
        <div role="alert" className="bg-red-50 text-danger text-sm p-3 rounded mb-4 border border-red-200">
          {formError}
        </div>
      )}

      <div>
        <label htmlFor="task-title" className="block text-sm font-semibold text-primary mb-1">
          Title
        </label>
        <input
          id="task-title"
          type="text"
          value={formData.title}
          onChange={(e) => onFieldChange('title', e.target.value)}
          disabled={formLoading}
          autoFocus
          className="w-full px-3 py-2 border-2 border-primary rounded text-text bg-white
            focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20
            disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          placeholder="What needs to be done?"
        />
      </div>

      <div>
        <label htmlFor="task-deadline" className="block text-sm font-semibold text-primary mb-1">
          Deadline
        </label>
        <input
          id="task-deadline"
          type="datetime-local"
          value={formData.deadline}
          onChange={(e) => onFieldChange('deadline', e.target.value)}
          disabled={formLoading}
          className="w-full px-3 py-2 border-2 border-primary rounded text-text bg-white
            focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20
            disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        />
      </div>

      <div>
        <label htmlFor="task-list" className="block text-sm font-semibold text-primary mb-1">
          List
        </label>
        <select
          id="task-list"
          value={formData.id_list}
          onChange={(e) => onFieldChange('id_list', e.target.value)}
          disabled={formLoading}
          className="w-full px-3 py-2 border-2 border-primary rounded text-text bg-white
            focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20
            disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <option value="">No list</option>
          {lists.map((list) => (
            <option key={list.id} value={list.id}>
              {list.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={formLoading}
          className="flex-1 py-2.5 border-2 border-primary text-primary font-bold rounded hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          CANCEL
        </button>
        <button
          type="submit"
          disabled={formLoading}
          className="flex-1 py-2.5 bg-secondary text-white font-bold rounded hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {formLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              SAVING...
            </span>
          ) : (
            mode === 'create' ? 'CREATE' : 'SAVE'
          )}
        </button>
      </div>
    </form>
  );
}
