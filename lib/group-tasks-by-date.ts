import type { TaskDto } from '@/types/task.types';

export type TaskDateGroup = {
  key: string;
  label: string;
  isOverdue: boolean;
  tasks: TaskDto[];
};

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDeadlineDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function groupTasksByDate(tasks: TaskDto[], now: Date = new Date()): TaskDateGroup[] {
  const overdue: TaskDto[] = [];
  const byDate = new Map<string, { date: Date; tasks: TaskDto[] }>();

  for (const task of tasks) {
    const deadline = new Date(task.deadline);

    if (!task.is_done && deadline.getTime() < now.getTime()) {
      overdue.push(task);
      continue;
    }

    const key = localDateKey(deadline);
    const existing = byDate.get(key);
    if (existing) {
      existing.tasks.push(task);
    } else {
      byDate.set(key, { date: deadline, tasks: [task] });
    }
  }

  const groups: TaskDateGroup[] = [];

  if (overdue.length > 0) {
    groups.push({
      key: 'overdue',
      label: 'Overdue',
      isOverdue: true,
      tasks: overdue,
    });
  }

  const dateGroups = Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b));
  for (const [key, group] of dateGroups) {
    groups.push({
      key,
      label: formatDeadlineDate(group.date),
      isOverdue: false,
      tasks: group.tasks,
    });
  }

  return groups;
}
