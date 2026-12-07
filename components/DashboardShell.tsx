'use client';

import { useState } from 'react';
import type { Profile } from '@/types/database';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';

interface DashboardShellProps {
  children: React.ReactNode;
  userProfile: Profile;
}

export default function DashboardShell({ children, userProfile }: DashboardShellProps) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">
      <Sidebar
        userProfile={userProfile}
        mobileOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
      />
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          userProfile={userProfile}
          onMenuToggle={() => setIsMobileNavOpen((open) => !open)}
          isMenuOpen={isMobileNavOpen}
        />
        <main className="min-w-0 w-full max-w-7xl flex-1 p-4 sm:p-6 mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
