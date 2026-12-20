'use client';

import { useEffect, useState } from 'react';
import type { UserDto } from '@/types/auth.types';

export function useCurrentUser() {
  const [user, setUser] = useState<UserDto | null>(null);
  const [userLoading, setUserLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (cancelled || !res.ok) return;

        const data = (await res.json()) as UserDto;
        if (!cancelled) setUser(data);
      } catch {
        // Leave the account block hidden when the user cannot be loaded.
      } finally {
        if (!cancelled) setUserLoading(false);
      }
    }

    loadUser();
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, userLoading };
}
