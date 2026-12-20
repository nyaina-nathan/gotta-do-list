export const TASK_TONES = [
  'bg-card-blue',
  'bg-card-peach',
  'bg-card-pink',
  'bg-card-lavender',
  'bg-card-mint',
  'bg-card-coral',
] as const;

export type TaskTone = (typeof TASK_TONES)[number];

export function getTaskTone(seed: string): TaskTone {
  let hash = 0;

  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  return TASK_TONES[hash % TASK_TONES.length];
}
