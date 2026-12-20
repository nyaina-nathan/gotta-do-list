'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ListDto, SetFavoriteResult } from '@/types/list.types';

export function useLists(refreshKey: number) {
  const [lists, setLists] = useState<ListDto[]>([]);
  const [listsLoading, setListsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/lists?perPage=100')
      .then(async (res) => {
        if (cancelled) return null;
        if (!res.ok) throw new Error('Failed to load lists');
        return res.json() as Promise<{ data: ListDto[] }>;
      })
      .then((result) => {
        if (!cancelled && result) {
          setLists(result.data);
          setListsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setListsLoading(false);
      });
    return () => { cancelled = true; };
  }, [refreshKey]);

  const createList = useCallback(async (title: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const renameList = useCallback(async (listId: string, title: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, title } : l)));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const deleteList = useCallback(async (listId: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/lists/${listId}`, { method: 'DELETE' });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const setFavorite = useCallback(async (listId: string, isFavorite: boolean): Promise<SetFavoriteResult> => {
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite }),
      });
      if (res.ok) {
        setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, isFavorite } : l)));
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

  return { lists, listsLoading, createList, renameList, deleteList, setFavorite };
}
