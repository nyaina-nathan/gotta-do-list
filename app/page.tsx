'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { TaskDto, TaskListResult } from '@/types/task.types';
import type { ListDto } from '@/types/list.types';

type Filter = 'all' | 'active' | 'done';

const NO_LIST = 'none';

function formatTaskDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isoToDatetimeLocal(iso: string): string {
  const d = new Date(iso);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export default function Home() {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [meta, setMeta] = useState({ page: 1, perPage: 20, total: 0, totalPage: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ title: '', deadline: '', id_list: '' });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const [lists, setLists] = useState<ListDto[]>([]);
  const [listsLoading, setListsLoading] = useState(true);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [newListTitle, setNewListTitle] = useState('');
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListTitle, setEditingListTitle] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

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

  useEffect(() => {
    let cancelled = false;

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('perPage', '20');
    if (filter !== 'all') params.set('is_done', String(filter === 'done'));
    if (selectedListId) params.set('id_list', selectedListId);

    fetch(`/api/tasks?${params}`)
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
  }, [page, filter, selectedListId, refreshKey, router]);

  function openCreateModal() {
    setFormData({
      title: '',
      deadline: '',
      id_list: selectedListId && selectedListId !== NO_LIST ? selectedListId : '',
    });
    setFormError('');
    setEditTaskId(null);
    setModalMode('create');
  }

  function openEditModal(task: TaskDto) {
    setFormData({
      title: task.title,
      deadline: isoToDatetimeLocal(task.deadline),
      id_list: task.id_list ?? '',
    });
    setFormError('');
    setEditTaskId(task.id);
    setModalMode('edit');
  }

  function closeModal() {
    setModalMode(null);
    setFormError('');
    setFormLoading(false);
  }

  async function handleToggle(task: TaskDto) {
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
  }

  async function handleDelete(taskId: string) {
    if (!window.confirm('Delete this task?')) return;

    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Failed to delete task');
      }
    } catch {
      setRefreshKey((k) => k + 1);
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const title = formData.title.trim();
    const deadline = formData.deadline;

    if (!title) { setFormError('Title is required'); return; }
    if (!deadline) { setFormError('Deadline is required'); return; }

    const deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) { setFormError('Invalid deadline'); return; }

    const body: Record<string, unknown> = {
      title,
      deadline: deadlineDate.toISOString(),
      id_list: formData.id_list ? formData.id_list : null,
    };

    setFormLoading(true);
    try {
      const isEdit = modalMode === 'edit' && editTaskId;
      const endpoint = isEdit ? `/api/tasks/${editTaskId}` : '/api/tasks';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Something went wrong');
      }

      closeModal();
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setFormLoading(false);
    }
  }

  async function handleCreateList(e: FormEvent) {
    e.preventDefault();
    const title = newListTitle.trim();
    if (!title) return;
    try {
      const res = await fetch('/api/lists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        setNewListTitle('');
        setRefreshKey((k) => k + 1);
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.message) setError(data.message);
      }
    } catch {
      // ignore
    }
  }

  async function handleRenameList(listId: string) {
    const title = editingListTitle.trim();
    if (!title) { setEditingListId(null); return; }
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, title } : l)));
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.message) setError(data.message);
      }
    } catch {
      // ignore
    } finally {
      setEditingListId(null);
    }
  }

  async function handleDeleteList(listId: string) {
    if (!window.confirm('Delete this list? Tasks in it will be unassigned.')) return;
    try {
      const res = await fetch(`/api/lists/${listId}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedListId === listId) setSelectedListId(null);
        setRefreshKey((k) => k + 1);
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.message) setError(data.message);
      }
    } catch {
      // ignore
    }
  }

  function selectList(listId: string | null) {
    setSelectedListId(listId);
    setPage(1);
  }

  function changeFilter(newFilter: Filter) {
    setFilter(newFilter);
    setPage(1);
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      router.push('/login');
    }
  }

  function isOverdue(task: TaskDto): boolean {
    if (task.is_done) return false;
    return new Date(task.deadline) < new Date();
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <header className="bg-primary text-white px-6 py-4 flex items-center justify-between">
        <h1 className="font-display text-3xl tracking-wide">GOTTA-DO LIST</h1>
        <button
          type="button"
          onClick={handleLogout}
          className="text-sm font-bold text-white/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
        >
          LOG OUT
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="w-56 shrink-0 border-r-2 border-primary/20 bg-white p-4 flex flex-col">
          <h2 className="font-display text-xl text-primary mb-3">LISTS</h2>

          <button
            type="button"
            onClick={() => selectList(null)}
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
                <div
                  key={list.id}
                  className={`group flex items-center gap-1 rounded px-1 ${
                    selectedListId === list.id ? 'bg-primary/10' : 'hover:bg-gray-50'
                  }`}
                >
                  {editingListId === list.id ? (
                    <input
                      autoFocus
                      value={editingListTitle}
                      onChange={(e) => setEditingListTitle(e.target.value)}
                      onBlur={() => handleRenameList(list.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameList(list.id);
                        if (e.key === 'Escape') setEditingListId(null);
                      }}
                      className="flex-1 min-w-0 px-2 py-1.5 text-sm border-2 border-primary rounded text-text bg-white focus:outline-none"
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => selectList(list.id)}
                        className={`flex-1 min-w-0 text-left truncate px-2 py-1.5 text-sm font-semibold transition-colors ${
                          selectedListId === list.id ? 'text-primary' : 'text-text hover:text-primary'
                        }`}
                      >
                        {list.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingListId(list.id);
                          setEditingListTitle(list.title);
                        }}
                        aria-label="Rename list"
                        className="opacity-0 group-hover:opacity-100 text-text/40 hover:text-secondary transition p-1"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteList(list.id)}
                        aria-label="Delete list"
                        className="opacity-0 group-hover:opacity-100 text-text/40 hover:text-danger transition p-1"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </>
                  )}
                </div>
              ))
            )}
          <button
            type="button"
            onClick={() => selectList(NO_LIST)}
            className={`text-left px-3 py-2 rounded font-semibold text-sm transition-colors ${
              selectedListId === NO_LIST
                ? 'bg-primary text-white'
                : 'text-primary hover:bg-gray-50'
            }`}
          >
            No list tasks
          </button>
          </div>



          <form onSubmit={handleCreateList} className="mt-3 pt-3 border-t-2 border-primary/10">
            <input
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="+ New list"
              className="w-full px-3 py-2 text-sm border-2 border-primary rounded text-text bg-white
                focus:outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-colors"
            />
          </form>
        </aside>

        <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex border-2 border-primary rounded">
              {(['all', 'active', 'done'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => changeFilter(f)}
                  className={`px-4 py-2 text-sm font-bold tracking-wide transition-colors ${
                    filter === f
                      ? 'bg-primary text-white'
                      : 'bg-white text-primary hover:bg-gray-50'
                  }`}
                >
                  {f === 'all' ? 'ALL' : f === 'active' ? 'ACTIVE' : 'DONE'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="bg-secondary text-white font-bold text-sm px-4 py-2 rounded hover:brightness-110 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
            >
              + NEW TASK
            </button>
          </div>

          {error && (
            <div role="alert" className="bg-red-50 text-danger text-sm p-3 rounded mb-4 border border-red-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-white border-2 border-primary/20 rounded animate-pulse" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-text text-lg mb-2">No tasks yet</p>
              <p className="text-text/60 text-sm mb-6">Create your first task to get started</p>
              <button
                type="button"
                onClick={openCreateModal}
                className="bg-secondary text-white font-bold px-6 py-3 rounded hover:brightness-110 transition-all"
              >
                + NEW TASK
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center gap-3 bg-white border-2 rounded p-3 transition-colors ${
                    task.is_done ? 'border-primary/30' : 'border-primary'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(task)}
                    className={`w-6 h-6 border-2 rounded flex-shrink-0 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${
                      task.is_done
                        ? 'bg-secondary border-secondary'
                        : 'border-primary hover:border-secondary'
                    }`}
                    aria-label={task.is_done ? 'Mark as incomplete' : 'Mark as complete'}
                  >
                    {task.is_done && (
                      <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-semibold truncate ${
                        task.is_done ? 'line-through text-text/50' : 'text-primary'
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-xs ${
                          isOverdue(task)
                            ? 'text-danger font-semibold'
                            : 'text-text/60'
                        }`}
                      >
                        {isOverdue(task) && '🔴 '}
                        {formatTaskDate(task.deadline)}
                      </p>
                      {task.list_title && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold truncate max-w-[10rem]">
                          {task.list_title}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    className="text-text/50 hover:text-secondary transition-colors p-1 focus-visible:outline-none focus-visible:text-secondary"
                    aria-label="Edit task"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(task.id)}
                    className="text-text/50 hover:text-danger transition-colors p-1 focus-visible:outline-none focus-visible:text-danger"
                    aria-label="Delete task"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {meta.totalPage > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-4 py-2 border-2 border-primary rounded font-bold text-sm text-primary hover:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                ← PREV
              </button>
              <span className="text-sm text-text font-semibold">
                Page {meta.page} of {meta.totalPage}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(meta.totalPage, p + 1))}
                disabled={page >= meta.totalPage}
                className="px-4 py-2 border-2 border-primary rounded font-bold text-sm text-primary hover:bg-gray-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                NEXT →
              </button>
            </div>
          )}
        </main>
      </div>

      {modalMode && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="bg-white border-2 border-primary rounded-lg p-6 w-full max-w-md shadow-xl">
            <h2 className="font-display text-2xl text-primary mb-4">
              {modalMode === 'create' ? 'NEW TASK' : 'EDIT TASK'}
            </h2>

            {formError && (
              <div role="alert" className="bg-red-50 text-danger text-sm p-3 rounded mb-4 border border-red-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label htmlFor="task-title" className="block text-sm font-semibold text-primary mb-1">
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((f) => ({ ...f, title: e.target.value }))}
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
                  onChange={(e) => setFormData((f) => ({ ...f, deadline: e.target.value }))}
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
                  onChange={(e) => setFormData((f) => ({ ...f, id_list: e.target.value }))}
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
                  onClick={closeModal}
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
                    modalMode === 'create' ? 'CREATE' : 'SAVE'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
