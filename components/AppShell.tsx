'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Sidebar from '@/components/Sidebar';
import type { UserRole } from '@/models/User';

interface SessionUser {
  username: string;
  displayName: string;
  role: UserRole;
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    if (pathname === '/login') return;
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Session expired');
        const result = await response.json();
        if (active) setUser(result.user);
      })
      .catch(() => {
        if (active) router.replace('/login');
      });
    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (pathname === '/login') return <>{children}</>;

  return (
    <div className="flex h-screen overflow-hidden">
      {user && <Sidebar user={user} />}
      <main className="flex-1 overflow-y-auto bg-gray-50">{children}</main>
    </div>
  );
}
