'use client';

import Link from 'next/link';
import type { ListDto } from '@/types/list.types';
import { getTaskTone } from '@/lib/task-tone';
import ProjectActions from './ProjectActions';

type Props = {
  project: ListDto;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDelete: (id: string) => void;
};

export default function ProjectCard({ project, onRename, onDelete }: Props) {
  const toneClass = getTaskTone(project.id);

  return (
    <article
      className={`task-card relative flex min-h-[132px] min-w-0 flex-col rounded-[22px] border border-white/70 p-4 shadow-card sm:p-5 ${toneClass}`}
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

        <div className="relative z-10 -mr-1 -mt-1 shrink-0">
          <ProjectActions project={project} onRename={onRename} onDelete={onDelete} />
        </div>
      </div>
    </article>
  );
}
