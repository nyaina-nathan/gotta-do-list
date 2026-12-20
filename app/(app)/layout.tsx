import type { ReactNode } from 'react';
import ProjectsProvider from '@/components/ProjectsProvider';
import AppShell from '@/components/AppShell';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ProjectsProvider>
      <AppShell>{children}</AppShell>
    </ProjectsProvider>
  );
}
