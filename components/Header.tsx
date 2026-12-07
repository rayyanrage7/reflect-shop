'use client';

import { Profile } from '@/types/database';
import { Menu, ShieldCheck, X } from 'lucide-react';

interface HeaderProps {
  userProfile?: Profile | null;
  onMenuToggle?: () => void;
  isMenuOpen?: boolean;
}

export default function Header({ userProfile, onMenuToggle, isMenuOpen = false }: HeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-3 shadow-xs sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuToggle && (
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 md:hidden"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight text-slate-800 sm:text-base">
            REFLECT Mobile Inventory & Service System
          </h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            Mobile Shop ERP • Inventory, POS, & Repair Tracking
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {userProfile && (
          <div className="flex items-center gap-1.5 rounded border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] text-slate-700 sm:gap-2 sm:px-2.5 sm:text-xs">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-600" />
            <span className="capitalize font-medium">{userProfile.role} Access</span>
          </div>
        )}
      </div>
    </header>
  );
}
