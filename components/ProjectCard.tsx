'use client';

import Link from 'next/link';
import type { ListDto } from '@/types/list.types';
import { getTaskTone } from '@/lib/task-tone';
import ProjectActions from './ProjectActions';

type Props = {
  project: ListDto;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string, isFavorite: boolean) => Promise<boolean>;
};

export default function ProjectCard({ project, onRename, onDelete, onToggleFavorite }: Props) {
  const toneClass = getTaskTone(project.id);

  return (
    <article
      className={`task-card relative flex min-h-[132px] min-w-0 flex-col rounded-[22px] border border-white/70 p-4 shadow-card sm:p-5 ${toneClass} ${
        project.isFavorite ? 'ring-1 ring-accent/30' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/projects/${project.id}`}
          className="group min-w-0 flex-1 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong focus-visible:ring-offset-2 focus-visible:ring-offset-white after:absolute after:inset-0 after:rounded-[22px] after:content-['']"
        >
          <h3 className="break-words text-[15px] font-bold leading-snug tracking-[-0.015em] text-ink">
            {project.title}
          </h3>
          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft/85 transition-colors group-hover:text-accent-strong">
            Open project
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </Link>

        <div className="relative z-10 -mr-1 -mt-1 flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(project.id, !project.isFavorite)}
            aria-label={project.isFavorite ? 'Unpin project' : 'Pin project'}
            aria-pressed={project.isFavorite}
            className={`pressable flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              project.isFavorite
                ? 'text-accent-strong hover:bg-accent-soft'
                : 'text-muted hover:bg-accent-soft hover:text-accent-strong'
            }`}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill={project.isFavorite ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth={1.9}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.75l2.55 5.17 5.7.83-4.13 4.02.98 5.68L12 16.77l-5.1 2.68.98-5.68-4.13-4.02 5.7-.83L12 3.75z" />
            </svg>
          </button>
          <ProjectActions project={project} onRename={onRename} onDelete={onDelete} />
        </div>
      </div>
    </article>
  );
}
