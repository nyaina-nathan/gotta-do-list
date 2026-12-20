'use client';

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useLists } from '@/hooks/useLists';
import { ListsContext } from '@/hooks/useListsContext';

export default function ListsProvider({ children }: { children: ReactNode }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const { lists, listsLoading, createList, renameList, deleteList, setFavorite } = useLists(refreshKey);

  const refreshLists = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  const handleCreateList = useCallback(async (title: string) => {
    const ok = await createList(title);
    if (ok) refreshLists();
    return ok;
  }, [createList, refreshLists]);

  const handleDeleteList = useCallback(async (id: string) => {
    const ok = await deleteList(id);
    if (ok) refreshLists();
    return ok;
  }, [deleteList, refreshLists]);

  const value = useMemo(
    () => ({
      lists,
      listsLoading,
      createList: handleCreateList,
      renameList,
      deleteList: handleDeleteList,
      setFavorite,
      refreshLists,
    }),
    [lists, listsLoading, handleCreateList, renameList, handleDeleteList, setFavorite, refreshLists]
  );

  return <ListsContext.Provider value={value}>{children}</ListsContext.Provider>;
}
