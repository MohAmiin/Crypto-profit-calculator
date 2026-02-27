'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '../../components/AppShell';
import { getAdminStats, resetShift, type AdminOverview, type DepartmentStat } from '../../lib/api';

const deptEmoji: Record<string, string> = {
  TOWER: '🗼',
  AVSEC: '🛡️',
  RFF: '🚒',
  OPS: '✈️',
};

export default function AdminDashboard() {
  const router = useRouter();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [departments, setDepartments] = useState<DepartmentStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetLoading, setResetLoading] = useState<string | null>(null);

  const fetchStats = async () => {
    const token = localStorage.getItem('airport_token');
    if (!token) return;
    try {
      const data = await getAdminStats(token);
      setOverview(data.overview);
      setDepartments(data.departments);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleResetShift = async (deptId: number, shift: string) => {
    const token = localStorage.getItem('airport_token');
    if (!token) return;
    setResetLoading(`${deptId}-${shift}`);
    try {
      await resetShift(token, deptId, shift);
      await fetchStats();
    } catch (err) {
      console.error('Reset failed:', err);
    } finally {
      setResetLoading(null);
    }
  };

  return (
    <AppShell requiredRole="admin">
      <div className="max-w-7xl mx-auto pt-8 lg:pt-0">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Airport operations overview and control center</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : overview ? (
          <>
            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard
                label="Total Departments"
                value={overview.total_departments}
                color="cyan"
              />
              <StatCard
                label="Total Equipment"
                value={overview.total_equipment}
                color="blue"
              />
              <StatCard
                label="Checked Today"
                value={overview.completed_today}
                subtitle={`${overview.pending_today} pending`}
                color="emerald"
              />
              <StatCard
                label="Maintenance Issues"
                value={overview.open_maintenance + overview.in_progress_maintenance}
                subtitle={`${overview.open_maintenance} open, ${overview.in_progress_maintenance} in progress`}
                color="amber"
              />
            </div>

            {/* Equipment Status Bar */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 mb-8">
              <h2 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Equipment Status Overview</h2>
              <div className="flex items-center gap-4 mb-3">
                <div className="flex-1 h-4 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{
                      width: `${overview.total_equipment > 0 ? (overview.operational_equipment / overview.total_equipment) * 100 : 0}%`,
                    }}
                  />
                </div>
                <span className="text-sm font-medium text-white min-w-[60px] text-right">
                  {overview.total_equipment > 0
                    ? Math.round((overview.operational_equipment / overview.total_equipment) * 100)
                    : 0}%
                </span>
              </div>
              <div className="flex gap-6 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  Operational: {overview.operational_equipment}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  Under Maintenance: {overview.maintenance_equipment}
                </span>
              </div>
            </div>

            {/* Department Cards */}
            <h2 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Department Status</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
              {departments.map((dept) => (
                <div
                  key={dept.id}
                  className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{deptEmoji[dept.code] || '📋'}</span>
                      <div>
                        <h3 className="text-white font-semibold">{dept.name}</h3>
                        <p className="text-xs text-slate-500">{dept.code} &middot; {dept.total_equipment} equipment</p>
                      </div>
                    </div>
                    <button
                      onClick={() => router.push(`/admin/department/${dept.id}`)}
                      className="px-3 py-1.5 text-xs font-medium text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 rounded-lg hover:bg-cyan-500/20 transition-all"
                    >
                      View Details
                    </button>
                  </div>

                  {/* Progress */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-slate-400 mb-1.5">
                      <span>Completion Today</span>
                      <span className="font-medium text-white">{dept.completion_percentage}%</span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          dept.completion_percentage >= 80
                            ? 'bg-emerald-500'
                            : dept.completion_percentage >= 40
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${dept.completion_percentage}%` }}
                      />
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                      <p className="text-lg font-bold text-emerald-400">{dept.operational}</p>
                      <p className="text-xs text-slate-500">Operational</p>
                    </div>
                    <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                      <p className="text-lg font-bold text-red-400">{dept.under_maintenance}</p>
                      <p className="text-xs text-slate-500">Maintenance</p>
                    </div>
                    <div className="text-center p-2 bg-slate-800/50 rounded-lg">
                      <p className="text-lg font-bold text-cyan-400">{dept.checked_today}</p>
                      <p className="text-xs text-slate-500">Checked</p>
                    </div>
                  </div>

                  {/* Reset Shift */}
                  <div className="flex gap-2">
                    {['morning', 'afternoon', 'night'].map((shift) => (
                      <button
                        key={shift}
                        onClick={() => handleResetShift(dept.id, shift)}
                        disabled={resetLoading === `${dept.id}-${shift}`}
                        className="flex-1 px-2 py-1.5 text-xs text-slate-400 bg-slate-800/50 border border-slate-700/50 rounded-lg hover:text-white hover:border-slate-600 transition-all disabled:opacity-50 capitalize"
                      >
                        {resetLoading === `${dept.id}-${shift}` ? '...' : `Reset ${shift}`}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-slate-400">Failed to load dashboard data.</p>
        )}
      </div>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  subtitle,
  color,
}: {
  label: string;
  value: number;
  subtitle?: string;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    cyan: 'from-cyan-500/10 to-cyan-500/5 border-cyan-500/20',
    blue: 'from-blue-500/10 to-blue-500/5 border-blue-500/20',
    emerald: 'from-emerald-500/10 to-emerald-500/5 border-emerald-500/20',
    amber: 'from-amber-500/10 to-amber-500/5 border-amber-500/20',
  };
  const textColor: Record<string, string> = {
    cyan: 'text-cyan-400',
    blue: 'text-blue-400',
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
  };

  return (
    <div className={`bg-gradient-to-br ${colorMap[color]} border rounded-2xl p-5`}>
      <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">{label}</p>
      <p className={`text-3xl font-bold ${textColor[color]}`}>{value}</p>
      {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
    </div>
  );
}
