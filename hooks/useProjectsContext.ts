'use client';

import { createContext, useContext } from 'react';
import type { ProjectDto, SetFavoriteResult } from '@/types/project.types';

export type ProjectsContextValue = {
  projects: ProjectDto[];
  projectsLoading: boolean;
  createProject: (title: string) => Promise<boolean>;
  renameProject: (id: string, title: string) => Promise<boolean>;
  deleteProject: (id: string) => Promise<boolean>;
  setFavorite: (id: string, isFavorite: boolean) => Promise<SetFavoriteResult>;
  refreshProjects: () => void;
};

export const ProjectsContext = createContext<ProjectsContextValue | null>(null);

export function useProjectsContext(): ProjectsContextValue {
  const context = useContext(ProjectsContext);
  if (!context) {
    throw new Error('useProjectsContext must be used within a ProjectsProvider');
  }
  return context;
}
