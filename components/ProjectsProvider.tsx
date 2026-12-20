'use client';

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useProjects } from '@/hooks/useProjects';
import { ProjectsContext } from '@/hooks/useProjectsContext';

export default function ProjectsProvider({ children }: { children: ReactNode }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const { projects, projectsLoading, createProject, renameProject, deleteProject, setFavorite } = useProjects(refreshKey);

  const refreshProjects = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  const handleCreateProject = useCallback(async (title: string) => {
    const ok = await createProject(title);
    if (ok) refreshProjects();
    return ok;
  }, [createProject, refreshProjects]);

  const handleDeleteProject = useCallback(async (id: string) => {
    const ok = await deleteProject(id);
    if (ok) refreshProjects();
    return ok;
  }, [deleteProject, refreshProjects]);

  const value = useMemo(
    () => ({
      projects,
      projectsLoading,
      createProject: handleCreateProject,
      renameProject,
      deleteProject: handleDeleteProject,
      setFavorite,
      refreshProjects,
    }),
    [projects, projectsLoading, handleCreateProject, renameProject, handleDeleteProject, setFavorite, refreshProjects]
  );

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
}
