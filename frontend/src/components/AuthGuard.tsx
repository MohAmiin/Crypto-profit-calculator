'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getStoredUser, getToken, User } from '../lib/auth';
import Sidebar from './Sidebar';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'staff';
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    const storedUser = getStoredUser();

    if (!token || !storedUser) {
      router.push('/login');
      return;
    }

    if (requiredRole && storedUser.role !== requiredRole) {
      if (storedUser.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/department');
      }
      return;
    }

    setUser(storedUser);
    setLoading(false);
  }, [router, requiredRole]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950">
      <Sidebar user={user} />
      <main className="ml-64 p-6 min-h-screen">
        {children}
      </main>
    </div>
  );
}
