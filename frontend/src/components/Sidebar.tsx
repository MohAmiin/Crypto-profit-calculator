'use client';

import { usePathname, useRouter } from 'next/navigation';
import { User, clearAuth } from '../lib/auth';

interface SidebarProps {
  user: User;
}

const departmentIcons: Record<string, string> = {
  TOWER: '🗼',
  AVSEC: '🛡️',
  RFF: '🚒',
  OPS: '✈️',
};

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + '/');

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-slate-900 text-white flex flex-col z-50">
      {/* Header */}
      <div className="p-5 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-500 flex items-center justify-center text-lg font-bold">
            A
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight">Airport Ops</h1>
            <p className="text-xs text-slate-400">Automation System</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {user.role === 'admin' ? (
          <>
            <p className="text-xs uppercase text-slate-500 font-semibold mb-3 tracking-wider">Admin Panel</p>
            <NavItem
              href="/admin"
              label="Dashboard"
              icon="📊"
              active={pathname === '/admin'}
              onClick={() => router.push('/admin')}
            />
            <NavItem
              href="/admin/maintenance"
              label="Maintenance Reports"
              icon="🔧"
              active={isActive('/admin/maintenance')}
              onClick={() => router.push('/admin/maintenance')}
            />
            <div className="pt-4">
              <p className="text-xs uppercase text-slate-500 font-semibold mb-3 tracking-wider">Departments</p>
              {['TOWER', 'AVSEC', 'RFF', 'OPS'].map((code) => (
                <NavItem
                  key={code}
                  href={`/admin/department/${code.toLowerCase()}`}
                  label={code}
                  icon={departmentIcons[code]}
                  active={isActive(`/admin/department/${code.toLowerCase()}`)}
                  onClick={() => router.push(`/admin/department/${code.toLowerCase()}`)}
                />
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="text-xs uppercase text-slate-500 font-semibold mb-3 tracking-wider">My Department</p>
            <NavItem
              href="/department"
              label={user.department_code || 'Department'}
              icon={departmentIcons[user.department_code || ''] || '📋'}
              active={isActive('/department')}
              onClick={() => router.push('/department')}
            />
          </>
        )}
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-sky-600 flex items-center justify-center text-sm font-bold">
            {user.full_name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.full_name}</p>
            <p className="text-xs text-slate-400 capitalize">{user.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors text-left"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}

function NavItem({ label, icon, active, onClick }: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
        active
          ? 'bg-sky-600 text-white font-medium shadow-lg shadow-sky-600/20'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <span className="text-base">{icon}</span>
      <span>{label}</span>
    </button>
  );
}
