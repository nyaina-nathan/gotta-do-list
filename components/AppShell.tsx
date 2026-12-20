'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import TaskHeader from './TaskHeader';
import ProjectSidebar from './ProjectSidebar';
import { useProjectsContext } from '@/hooks/useProjectsContext';
import { useCurrentUser } from '@/hooks/useCurrentUser';

export default function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { projects, projectsLoading } = useProjectsContext();
  const { user, userLoading } = useCurrentUser();

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch {
      router.push('/login');
    }
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink md:grid md:h-dvh md:grid-cols-[248px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:overflow-hidden">
      <TaskHeader onMenuToggle={() => setSidebarOpen(true)} />

      <ProjectSidebar
        projects={projects}
        projectsLoading={projectsLoading}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        user={user}
        userLoading={userLoading}
      />

      {children}
    </div>
  );
}
