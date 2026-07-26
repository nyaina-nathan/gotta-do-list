'use client';

import type { ListDto } from '@/types/list.types';
import ListSidebarItem from './ListSidebarItem';
import CreateListForm from './CreateListForm';

const NO_LIST = 'none';

type Props = {
  lists: ListDto[];
  listsLoading: boolean;
  selectedListId: string | null;
  error: string;
  onSelectList: (id: string | null) => void;
  onCreateList: (title: string) => Promise<boolean>;
  onRenameList: (id: string, title: string) => Promise<boolean>;
  onDeleteList: (id: string) => void;
};

export default function ListSidebar({
  lists,
  listsLoading,
  selectedListId,
  onSelectList,
  onCreateList,
  onRenameList,
  onDeleteList,
}: Props) {
  return (
    <aside className="w-56 shrink-0 border-r-2 border-primary/20 bg-white p-4 flex flex-col">
      <h2 className="font-display text-xl text-primary mb-3">LISTS</h2>

      <button
        type="button"
        onClick={() => onSelectList(null)}
        className={`text-left px-3 py-2 rounded font-semibold text-sm mb-1 transition-colors ${
          selectedListId === null
            ? 'bg-primary text-white'
            : 'text-primary hover:bg-gray-50'
        }`}
      >
        All Lists
      </button>

      <div className="flex-1 overflow-y-auto space-y-1">
        {listsLoading ? (
          <div className="h-8 bg-gray-100 rounded animate-pulse" />
        ) : lists.length === 0 ? (
          <p className="text-text/50 text-xs px-3 py-2">No lists yet</p>
        ) : (
          lists.map((list) => (
            <ListSidebarItem
              key={list.id}
              list={list}
              isSelected={selectedListId === list.id}
              onSelect={onSelectList}
              onRename={onRenameList}
              onDelete={onDeleteList}
            />
          ))
        )}
        <button
          type="button"
          onClick={() => onSelectList(NO_LIST)}
          className={`text-left px-3 py-2 rounded font-semibold text-sm transition-colors ${
            selectedListId === NO_LIST
              ? 'bg-primary text-white'
              : 'text-primary hover:bg-gray-50'
          }`}
        >
          No list tasks
        </button>
      </div>

      <CreateListForm onCreate={onCreateList} />
    </aside>
  );
}
