import type { ReactNode } from 'react';
import ListsProvider from '@/components/ListsProvider';
import AppShell from '@/components/AppShell';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ListsProvider>
      <AppShell>{children}</AppShell>
    </ListsProvider>
  );
}
