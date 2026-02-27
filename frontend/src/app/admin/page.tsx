'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '../../components/AuthGuard';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';

interface DepartmentStat {
  id: number;
  name: string;
  code: string;
  total_equipment: number;
  operational: number;
  under_maintenance: number;
  checked_today: number;
}

interface Stats {
  total_departments: number;
  total_equipment: number;
  operational_equipment: number;
  maintenance_equipment: number;
  completed_today: number;
  pending_today: number;
  open_maintenance: number;
  department_stats: DepartmentStat[];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api.getAdminStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const deptIcons: Record<string, string> = {
    TOWER: '🗼',
    AVSEC: '🛡️',
    RFF: '🚒',
    OPS: '✈️',
  };

  return (
    <AuthGuard requiredRole="admin">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Airport operations overview and control center</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : stats ? (
          <>
            {/* Overview Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard title="Total Departments" value={stats.total_departments} color="sky" />
              <StatCard title="Total Equipment" value={stats.total_equipment} subtitle={`${stats.operational_equipment} operational`} color="emerald" />
              <StatCard title="Checked Today" value={stats.completed_today} subtitle={`${stats.pending_today} pending`} color="violet" />
              <StatCard title="Open Maintenance" value={stats.open_maintenance} subtitle="Requires attention" color="rose" />
            </div>

            {/* Department Cards */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-white mb-4">Department Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stats.department_stats.map((dept) => {
                  const completionPct = dept.total_equipment > 0
                    ? Math.round((dept.checked_today / dept.total_equipment) * 100)
                    : 0;

                  return (
                    <button
                      key={dept.id}
                      onClick={() => router.push(`/admin/department/${dept.code.toLowerCase()}`)}
                      className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-5 hover:border-sky-500/30 transition-all text-left group"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{deptIcons[dept.code] || '📋'}</span>
                          <div>
                            <h3 className="font-semibold text-white group-hover:text-sky-400 transition-colors">{dept.name}</h3>
                            <p className="text-xs text-slate-500">{dept.code}</p>
                          </div>
                        </div>
                        <span className="text-slate-600 group-hover:text-sky-500 transition-colors text-lg">&rarr;</span>
                      </div>

                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <div>
                          <p className="text-xs text-slate-500">Equipment</p>
                          <p className="text-lg font-bold text-white">{dept.total_equipment}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Operational</p>
                          <p className="text-lg font-bold text-emerald-400">{dept.operational}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Maintenance</p>
                          <p className="text-lg font-bold text-amber-400">{dept.under_maintenance}</p>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">Today&apos;s Progress</span>
                          <span className="text-slate-400">{completionPct}%</span>
                        </div>
                        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-sky-500 to-sky-400 rounded-full transition-all duration-500"
                            style={{ width: `${completionPct}%` }}
                          ></div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Maintenance Overview */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white">Recent Maintenance Issues</h2>
                <button
                  onClick={() => router.push('/admin/maintenance')}
                  className="text-sm text-sky-400 hover:text-sky-300 transition-colors"
                >
                  View All &rarr;
                </button>
              </div>
              <MaintenancePreview />
            </div>
          </>
        ) : (
          <p className="text-slate-400">Failed to load dashboard data.</p>
        )}
      </div>
    </AuthGuard>
  );
}

function MaintenancePreview() {
  const [reports, setReports] = useState<Array<{
    id: number;
    equipment_name: string;
    department_name: string;
    department_code: string;
    issue: string;
    status: string;
    reported_by_name: string;
    reported_at: string;
  }>>([]);

  useEffect(() => {
    api.getMaintenanceReports().then((data) => {
      setReports(data.reports.slice(0, 5));
    }).catch(console.error);
  }, []);

  if (reports.length === 0) {
    return (
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-8 text-center">
        <p className="text-slate-500 text-sm">No maintenance reports</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-700/50">
            <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Equipment</th>
            <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Department</th>
            <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Issue</th>
            <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Status</th>
            <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Reported</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <tr key={report.id} className="border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors">
              <td className="px-5 py-3 text-sm text-white">{report.equipment_name}</td>
              <td className="px-5 py-3 text-sm text-slate-400">{report.department_code}</td>
              <td className="px-5 py-3 text-sm text-slate-300 max-w-xs truncate">{report.issue}</td>
              <td className="px-5 py-3"><StatusBadge status={report.status} size="sm" /></td>
              <td className="px-5 py-3 text-xs text-slate-500">{new Date(report.reported_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
