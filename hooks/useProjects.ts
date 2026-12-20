'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ProjectDto, SetFavoriteResult } from '@/types/project.types';

export function useProjects(refreshKey: number) {
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/projects?perPage=100')
      .then(async (res) => {
        if (cancelled) return null;
        if (!res.ok) throw new Error('Failed to load projects');
        return res.json() as Promise<{ data: ProjectDto[] }>;
      })
      .then((result) => {
        if (!cancelled && result) {
          setProjects(result.data);
          setProjectsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setProjectsLoading(false);
      });
    return () => { cancelled = true; };
  }, [refreshKey]);

  const createProject = useCallback(async (title: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const renameProject = useCallback(async (projectId: string, title: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        setProjects((prev) => prev.map((l) => (l.id === projectId ? { ...l, title } : l)));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const deleteProject = useCallback(async (projectId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const setFavorite = useCallback(async (projectId: string, isFavorite: boolean): Promise<SetFavoriteResult> => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite }),
      });
      if (res.ok) {
        setProjects((prev) => prev.map((l) => (l.id === projectId ? { ...l, isFavorite } : l)));
        return { ok: true };
      }
      const data = await res.json().catch(() => ({}));
      return {
        ok: false,
        error: typeof data.message === 'string' ? data.message : 'Failed to update favorite',
      };
    } catch {
      return { ok: false, error: 'Failed to update favorite' };
    }
  }, []);

  return { projects, projectsLoading, createProject, renameProject, deleteProject, setFavorite };
}
