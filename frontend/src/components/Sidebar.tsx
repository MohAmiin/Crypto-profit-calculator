'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { User } from '../lib/api';

interface SidebarProps {
  user: User;
  onLogout: () => void;
}

const departmentIcons: Record<string, string> = {
  TOWER: '🗼',
  AVSEC: '🛡️',
  RFF: '🚒',
  OPS: '✈️',
};

export default function Sidebar({ user, onLogout }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/');

  const navLinkClass = (path: string) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
      isActive(path)
        ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
        : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
    }`;

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-300 hover:text-white"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          {mobileOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full bg-slate-900 border-r border-slate-800 z-40 transition-all duration-300 flex flex-col ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-white truncate">Airport Ops</h1>
                <p className="text-xs text-slate-500 truncate">Control System</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {user.role === 'admin' ? (
            <>
              <p className={`px-4 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider ${collapsed ? 'hidden' : ''}`}>
                Overview
              </p>
              <Link href="/admin" className={navLinkClass('/admin')}>
                <span className="text-lg">📊</span>
                {!collapsed && <span>Dashboard</span>}
              </Link>
              <Link href="/admin/maintenance" className={navLinkClass('/admin/maintenance')}>
                <span className="text-lg">🔧</span>
                {!collapsed && <span>Maintenance</span>}
              </Link>

              <p className={`px-4 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider mt-4 ${collapsed ? 'hidden' : ''}`}>
                Departments
              </p>
              <Link href="/admin/department/1" className={navLinkClass('/admin/department/1')}>
                <span className="text-lg">🗼</span>
                {!collapsed && <span>Tower</span>}
              </Link>
              <Link href="/admin/department/2" className={navLinkClass('/admin/department/2')}>
                <span className="text-lg">🛡️</span>
                {!collapsed && <span>AVSEC</span>}
              </Link>
              <Link href="/admin/department/3" className={navLinkClass('/admin/department/3')}>
                <span className="text-lg">🚒</span>
                {!collapsed && <span>RFF</span>}
              </Link>
              <Link href="/admin/department/4" className={navLinkClass('/admin/department/4')}>
                <span className="text-lg">✈️</span>
                {!collapsed && <span>Operations</span>}
              </Link>
            </>
          ) : (
            <>
              <p className={`px-4 py-2 text-xs font-semibold text-slate-600 uppercase tracking-wider ${collapsed ? 'hidden' : ''}`}>
                My Department
              </p>
              <Link href="/department" className={navLinkClass('/department')}>
                <span className="text-lg">{departmentIcons[user.department_code || ''] || '📋'}</span>
                {!collapsed && <span>Equipment Checklist</span>}
              </Link>
              <Link href="/department/logs" className={navLinkClass('/department/logs')}>
                <span className="text-lg">📝</span>
                {!collapsed && <span>Shift Logs</span>}
              </Link>
            </>
          )}
        </nav>

        {/* User info */}
        <div className="p-3 border-t border-slate-800">
          <div className={`flex items-center gap-3 px-3 py-2 ${collapsed ? 'justify-center' : ''}`}>
            <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold">
              {user.full_name.charAt(0)}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
                <p className="text-xs text-slate-500 truncate">
                  {user.role === 'admin' ? 'Administrator' : user.department_name}
                </p>
              </div>
            )}
          </div>
          <button
            onClick={onLogout}
            className={`mt-2 w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all ${collapsed ? 'justify-center' : ''}`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>

        {/* Collapse toggle (desktop) */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-slate-800 border border-slate-700 rounded-full items-center justify-center text-slate-400 hover:text-white transition-colors"
        >
          <svg className={`w-3 h-3 transition-transform ${collapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </aside>
    </>
  );
}
