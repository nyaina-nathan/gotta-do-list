'use client';

import Link from 'next/link';
import type { ProjectDto } from '@/types/project.types';

type Props = {
  project: ProjectDto;
  isSelected: boolean;
  onNavigate?: () => void;
};

export default function ProjectSidebarItem({ project, isSelected, onNavigate }: Props) {
  return (
    <Link
      href={`/projects/${project.id}`}
      onClick={onNavigate}
      aria-current={isSelected ? 'page' : undefined}
      className={`flex min-w-0 items-center gap-2 rounded-[14px] px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        isSelected
          ? 'bg-white text-ink shadow-pill'
          : 'text-ink-soft hover:bg-white/60 hover:text-ink'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${isSelected ? 'bg-accent' : 'bg-line-strong'}`}
        aria-hidden="true"
      />
      <span className={`truncate ${isSelected ? 'font-bold text-ink' : 'font-medium'}`}>
        {project.title}
      </span>
    </Link>
  );
}
