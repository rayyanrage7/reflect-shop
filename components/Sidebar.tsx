'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Wrench,
  BarChart3,
  Users,
  Settings,
  LogOut,
  Smartphone,
  ExternalLink,
} from 'lucide-react';
import { Profile } from '@/types/database';

interface SidebarProps {
  userProfile?: Profile | null;
  onLogout?: () => void;
  mobileOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({
  userProfile,
  mobileOpen = false,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Purchase', href: '/purchase', icon: ShoppingCart },
    { name: 'Inventory', href: '/inventory', icon: Package },
    { name: 'Sales & Billing', href: '/sales', icon: Smartphone },
    { name: 'Service / Repairs', href: '/service', icon: Wrench },
    { name: 'Reports & Analytics', href: '/reports', icon: BarChart3 },
  ];

  if (userProfile?.role === 'admin') {
    navigation.push({ name: 'Staff Management', href: '/staff', icon: Users });
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex h-full w-72 flex-col overflow-y-auto border-r border-slate-800 bg-slate-900 text-slate-300 transition-transform md:sticky md:top-0 md:h-screen md:min-h-screen md:w-64 md:shrink-0 md:translate-x-0 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-slate-950/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-sky-600 text-white flex items-center justify-center font-bold text-lg tracking-wider">
            R
          </div>
          <div>
            <span className="font-semibold text-white tracking-tight text-lg">REFLECT</span>
            <span className="block text-[10px] text-slate-400 tracking-wider font-mono">MOBILE CARE</span>
          </div>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <div className="text-[11px] font-semibold text-slate-400 uppercase px-3 mb-2 tracking-wider">
          Management
        </div>
        {navigation.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md font-medium transition-colors ${
                isActive
                  ? 'bg-sky-600 text-white font-semibold'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
              onClick={onClose}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.name}</span>
            </Link>
          );
        })}

        <div className="pt-4 text-[11px] font-semibold text-slate-400 uppercase px-3 mb-2 tracking-wider">
          Public Portal
        </div>
        <Link
          href="/track-repair"
          target="_blank"
          onClick={onClose}
          className="flex items-center justify-between px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
        >
          <span className="flex items-center gap-3">
            <Wrench className="w-4 h-4 text-sky-400" />
            Track Repair
          </span>
          <ExternalLink className="w-3.5 h-3.5 opacity-70" />
        </Link>
      </nav>

      {/* User profile info & logout */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center justify-between mb-3">
          <div className="overflow-hidden pr-2">
            <p className="text-sm font-medium text-white truncate">
              {userProfile?.full_name || 'Staff User'}
            </p>
            <p className="text-xs text-slate-400 capitalize flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${userProfile?.role === 'admin' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
              {userProfile?.role || 'staff'}
            </p>
          </div>
        </div>

        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700 rounded transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </form>
      </div>
    </aside>
  );
}
