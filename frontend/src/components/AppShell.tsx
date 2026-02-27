'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import type { User } from '../lib/api';

interface AppShellProps {
  children: ReactNode;
  requiredRole?: 'admin' | 'staff';
}

export default function AppShell({ children, requiredRole }: AppShellProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('airport_token');
    const userData = localStorage.getItem('airport_user');

    if (!token || !userData) {
      router.replace('/login');
      return;
    }

    try {
      const parsed = JSON.parse(userData) as User;
      if (requiredRole && parsed.role !== requiredRole) {
        router.replace(parsed.role === 'admin' ? '/admin' : '/department');
        return;
      }
      setUser(parsed);
    } catch {
      router.replace('/login');
    } finally {
      setLoading(false);
    }
  }, [router, requiredRole]);

  const handleLogout = () => {
    localStorage.removeItem('airport_token');
    localStorage.removeItem('airport_user');
    router.replace('/login');
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="lg:ml-64 min-h-screen transition-all duration-300">
        <div className="p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
