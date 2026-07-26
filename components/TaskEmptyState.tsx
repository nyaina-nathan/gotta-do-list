'use client';

type Props = {
  onCreateTask: () => void;
};

export default function TaskEmptyState({ onCreateTask }: Props) {
  return (
    <div className="text-center py-16">
      <p className="text-text text-lg mb-2">No tasks yet</p>
      <p className="text-text/60 text-sm mb-6">Create your first task to get started</p>
      <button
        type="button"
        onClick={onCreateTask}
        className="bg-secondary text-white font-bold px-6 py-3 rounded hover:brightness-110 transition-all"
      >
        + NEW TASK
      </button>
    </div>
  );
}
