'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('airport_token');
    if (token) {
      const user = localStorage.getItem('airport_user');
      if (user) {
        const parsed = JSON.parse(user);
        if (parsed.role === 'admin') {
          router.replace('/admin');
        } else {
          router.replace('/department');
        }
        return;
      }
    }
    router.replace('/login');
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-slate-400 text-sm">Loading Airport Operations System...</p>
      </div>
    </div>
  );
}
