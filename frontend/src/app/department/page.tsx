'use client';

import { useEffect, useState } from 'react';
import AppShell from '../../components/AppShell';
import EquipmentChecklist from '../../components/EquipmentChecklist';
import type { User } from '../../lib/api';

export default function DepartmentPage() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const userData = localStorage.getItem('airport_user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  if (!user || !user.department_id) {
    return (
      <AppShell requiredRole="staff">
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell requiredRole="staff">
      <div className="max-w-5xl mx-auto pt-8 lg:pt-0">
        <EquipmentChecklist
          departmentId={user.department_id}
          departmentName={user.department_name || 'My Department'}
        />
      </div>
    </AppShell>
  );
}
