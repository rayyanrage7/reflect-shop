'use client';

import { Profile } from '@/types/database';
import { Bell, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  userProfile?: Profile | null;
}

export default function Header({ userProfile }: HeaderProps) {
  return (
    <header className="h-16 border-b border-slate-200 bg-white px-6 flex items-center justify-between sticky top-0 z-10 shadow-xs">
      <div>
        <h1 className="text-base font-semibold text-slate-800 tracking-tight">
          REFLECT Mobile Inventory & Service System
        </h1>
        <p className="text-xs text-slate-500">
          Mobile Shop ERP • Inventory, POS, & Repair Tracking
        </p>
      </div>

      <div className="flex items-center gap-4">
        {userProfile && (
          <div className="flex items-center gap-2 text-xs bg-slate-100 text-slate-700 px-2.5 py-1 rounded border border-slate-200">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
            <span className="capitalize font-medium">{userProfile.role} Access</span>
          </div>
        )}
      </div>
    </header>
  );
}
