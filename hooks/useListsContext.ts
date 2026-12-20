'use client';

import { createContext, useContext } from 'react';
import type { ListDto, SetFavoriteResult } from '@/types/list.types';

export type ListsContextValue = {
  lists: ListDto[];
  listsLoading: boolean;
  createList: (title: string) => Promise<boolean>;
  renameList: (id: string, title: string) => Promise<boolean>;
  deleteList: (id: string) => Promise<boolean>;
  setFavorite: (id: string, isFavorite: boolean) => Promise<SetFavoriteResult>;
  refreshLists: () => void;
};

export const ListsContext = createContext<ListsContextValue | null>(null);

export function useListsContext(): ListsContextValue {
  const context = useContext(ListsContext);
  if (!context) {
    throw new Error('useListsContext must be used within a ListsProvider');
  }
  return context;
}
