'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, UserRound } from 'lucide-react';
import Sidebar from '@/components/Sidebar';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === '/receptionist' || pathname.startsWith('/receptionist/')) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-y-auto bg-gray-50">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 pl-12 sm:pl-0">
            <p className="hidden text-sm font-semibold text-slate-500 sm:block">Dashboards</p>
            <nav aria-label="Dashboard switcher" className="ml-auto flex items-center gap-2">
              <Link
                href="/"
                aria-current={pathname === '/' ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  pathname === '/'
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/10'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                Clinic dashboard
              </Link>
              <Link
                href="/receptionist"
                aria-current={pathname === '/receptionist' ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  pathname === '/receptionist'
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/10'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <UserRound className="h-4 w-4" />
                Receptionist dashboard
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
