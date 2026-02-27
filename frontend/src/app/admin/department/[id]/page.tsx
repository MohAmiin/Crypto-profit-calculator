'use client';

import { useEffect, useState, use } from 'react';
import AppShell from '../../../../components/AppShell';
import EquipmentChecklist from '../../../../components/EquipmentChecklist';
import { getDepartment } from '../../../../lib/api';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function AdminDepartmentPage({ params }: PageProps) {
  const { id } = use(params);
  const departmentId = parseInt(id);
  const [deptName, setDeptName] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('airport_token');
    if (!token) return;
    getDepartment(token, departmentId)
      .then((data) => setDeptName(data.department.name))
      .catch(console.error);
  }, [departmentId]);

  return (
    <AppShell requiredRole="admin">
      <div className="max-w-7xl mx-auto pt-8 lg:pt-0">
        <EquipmentChecklist departmentId={departmentId} departmentName={deptName} isAdmin />
      </div>
    </AppShell>
  );
}
