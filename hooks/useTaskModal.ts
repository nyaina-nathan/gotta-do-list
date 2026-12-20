'use client';

import { useState, useCallback } from 'react';
import type { TaskDto } from '@/types/task.types';
import { isoToDatetimeLocal } from '@/lib/task-date';

export type ModalMode = 'create' | 'edit' | null;

export type FormData = {
  title: string;
  deadline: string;
  id_project: string;
};

export function useTaskModal() {
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({ title: '', deadline: '', id_project: '' });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const openCreate = useCallback((selectedProjectId: string | null) => {
    setFormData({
      title: '',
      deadline: '',
      id_project: selectedProjectId && selectedProjectId !== 'none' ? selectedProjectId : '',
    });
    setFormError('');
    setEditTaskId(null);
    setModalMode('create');
  }, []);

  const openEdit = useCallback((task: TaskDto) => {
    setFormData({
      title: task.title,
      deadline: isoToDatetimeLocal(task.deadline),
      id_project: task.id_project ?? '',
    });
    setFormError('');
    setEditTaskId(task.id);
    setModalMode('edit');
  }, []);

  const close = useCallback(() => {
    setModalMode(null);
    setFormError('');
    setFormLoading(false);
  }, []);

  const updateField = useCallback(<K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const setError = useCallback((msg: string) => {
    setFormError(msg);
  }, []);

  const setLoading = useCallback((v: boolean) => {
    setFormLoading(v);
  }, []);

  return {
    modalMode,
    editTaskId,
    formData,
    formError,
    formLoading,
    openCreate,
    openEdit,
    close,
    updateField,
    setError,
    setLoading,
  };
}
