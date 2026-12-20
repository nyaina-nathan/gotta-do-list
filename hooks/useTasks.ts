'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { TaskDto, TaskListResult } from '@/types/task.types';

export type Filter = 'all' | 'active' | 'done';

export function useTasks(params: {
  page: number;
  filter: Filter;
  selectedProjectId: string | null;
  refreshKey: number;
  perPage?: number;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [meta, setMeta] = useState({ page: 1, perPage: 20, total: 0, totalPage: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const q = new URLSearchParams();
    q.set('page', String(params.page));
    q.set('perPage', String(params.perPage ?? 20));
    if (params.filter !== 'all') q.set('is_done', String(params.filter === 'done'));
    if (params.selectedProjectId) q.set('id_project', params.selectedProjectId);

    fetch(`/api/tasks?${q}`)
      .then(async (res) => {
        if (cancelled) return null;
        if (!res.ok) {
          if (res.status === 401) { router.push('/login'); return null; }
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || 'Failed to load tasks');
        }
        return res.json() as Promise<TaskListResult>;
      })
      .then((result) => {
        if (!cancelled && result) {
          setTasks(result.data);
          setMeta(result.meta);
          setError('');
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Something went wrong');
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [params.page, params.filter, params.selectedProjectId, params.perPage, params.refreshKey, router]);

  const toggleTask = useCallback(async (task: TaskDto) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, is_done: !t.is_done } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_done: !task.is_done }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to update task');
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, is_done: task.is_done } : t))
      );
    }
  }, []);

  const deleteTask = useCallback(async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to delete task');
      }
    } catch {
      return false;
    }
    return true;
  }, []);

  return { tasks, meta, loading, error, toggleTask, deleteTask };
}
