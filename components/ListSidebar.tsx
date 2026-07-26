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
  isOpen: boolean;
  onSelectList: (id: string | null) => void;
  onClose: () => void;
  onCreateList: (title: string) => Promise<boolean>;
  onRenameList: (id: string, title: string) => Promise<boolean>;
  onDeleteList: (id: string) => void;
};

export default function ListSidebar({
  lists,
  listsLoading,
  selectedListId,
  isOpen,
  onSelectList,
  onClose,
  onCreateList,
  onRenameList,
  onDeleteList,
}: Props) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-64 bg-white border-r-2 border-primary/20 p-4 flex flex-col
          transform transition-transform duration-200
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:static md:translate-x-0 md:w-56 md:z-auto
        `}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl text-primary">LISTS</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lists"
            className="md:hidden text-text/50 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <button
          type="button"
          onClick={() => { onSelectList(null); onClose(); }}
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
                onSelect={(id) => { onSelectList(id); onClose(); }}
                onRename={onRenameList}
                onDelete={onDeleteList}
              />
            ))
          )}
          <button
            type="button"
            onClick={() => { onSelectList(NO_LIST); onClose(); }}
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
    </>
  );
}
