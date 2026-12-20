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
      <div
        className={`fixed inset-0 z-30 bg-ink/25 backdrop-blur-[2px] transition-opacity duration-200 md:hidden ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Lists"
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(19rem,calc(100vw-2.5rem))] flex-col bg-sidebar px-4 pb-4 pt-4 transition-[transform,visibility] duration-300 ease-drawer motion-reduce:transition-none sm:px-5 sm:pb-5 sm:pt-5 md:static md:col-start-1 md:row-span-2 md:row-start-1 md:z-auto md:visible md:w-auto md:translate-x-0 md:border-r md:border-white/70 md:transition-none ${
          isOpen ? 'visible translate-x-0 shadow-dialog' : 'invisible -translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-accent text-white shadow-[0_10px_20px_-10px_rgba(109,74,255,0.9)]"
              aria-hidden="true"
            >
              <svg className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.2 4.2L19 7" />
              </svg>
            </span>
            <span className="text-[17px] font-extrabold lowercase tracking-[-0.04em] text-ink">
              gotta-do
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lists"
            className="pressable flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-white/70 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav aria-label="Task lists" className="flex min-h-0 flex-1 flex-col">
          <button
            type="button"
            onClick={() => { onSelectList(null); onClose(); }}
            aria-current={selectedListId === null ? 'page' : undefined}
            className={`pressable flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              selectedListId === null
                ? 'bg-white text-ink shadow-pill'
                : 'text-ink-soft hover:bg-white/60 hover:text-ink'
            }`}
          >
            <svg
              className={`h-[18px] w-[18px] shrink-0 ${selectedListId === null ? 'text-accent-strong' : 'text-muted'}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.2 12.2l2.5 2.5 5.1-5.2" />
            </svg>
            <span className="truncate">All lists</span>
          </button>

          <p className="mb-2 mt-6 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Lists
          </p>

          <div className="-mr-1 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
            {listsLoading ? (
              <div className="space-y-2 px-1" aria-hidden="true">
                <div className="h-9 animate-pulse rounded-[14px] bg-white/65 motion-reduce:animate-none" />
                <div className="h-9 w-4/5 animate-pulse rounded-[14px] bg-white/50 motion-reduce:animate-none" />
              </div>
            ) : lists.length === 0 ? (
              <p className="px-3 py-2 text-xs font-medium text-muted">No lists yet</p>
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
              aria-current={selectedListId === NO_LIST ? 'page' : undefined}
              className={`pressable flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                selectedListId === NO_LIST
                  ? 'bg-white text-ink shadow-pill'
                  : 'text-ink-soft hover:bg-white/60 hover:text-ink'
              }`}
            >
              <svg
                className={`h-[18px] w-[18px] shrink-0 ${selectedListId === NO_LIST ? 'text-accent-strong' : 'text-muted'}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.9}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" strokeDasharray="3.2 3.2" />
              </svg>
              <span className="truncate">No list tasks</span>
            </button>
          </div>
        </nav>

        <CreateListForm onCreate={onCreateList} />
      </aside>
    </>
  );
}
