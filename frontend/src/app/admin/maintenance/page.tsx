'use client';

import { useEffect, useState } from 'react';
import AppShell from '../../../components/AppShell';
import { getMaintenanceReports, updateMaintenanceStatus, type MaintenanceReport } from '../../../lib/api';

export default function MaintenancePage() {
  const [reports, setReports] = useState<MaintenanceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');
  const [updating, setUpdating] = useState<number | null>(null);

  const fetchReports = async () => {
    const token = localStorage.getItem('airport_token');
    if (!token) return;
    try {
      const data = await getMaintenanceReports(token, filter || undefined);
      setReports(data.reports);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filter]);

  const handleStatusUpdate = async (id: number, newStatus: string) => {
    const token = localStorage.getItem('airport_token');
    if (!token) return;
    setUpdating(id);
    try {
      await updateMaintenanceStatus(token, id, newStatus);
      await fetchReports();
    } catch (err) {
      console.error('Update failed:', err);
    } finally {
      setUpdating(null);
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      open: 'bg-red-500/10 text-red-400 border-red-500/20',
      in_progress: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      resolved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    };
    return `inline-flex px-2.5 py-1 text-xs font-medium rounded-full border ${styles[status] || 'bg-slate-500/10 text-slate-400'}`;
  };

  return (
    <AppShell requiredRole="admin">
      <div className="max-w-7xl mx-auto pt-8 lg:pt-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Maintenance Reports</h1>
            <p className="text-slate-400 text-sm mt-1">Track and manage equipment maintenance across all departments</p>
          </div>
          <div className="flex gap-2">
            {['', 'open', 'in_progress', 'resolved'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all capitalize ${
                  filter === f
                    ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                    : 'text-slate-400 border-slate-700 hover:text-white hover:border-slate-600'
                }`}
              >
                {f || 'All'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-500 text-lg">No maintenance reports found</p>
            <p className="text-slate-600 text-sm mt-1">All equipment is running smoothly</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <div
                key={report.id}
                className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-white font-semibold truncate">{report.equipment_name}</h3>
                      <span className={statusBadge(report.status)}>
                        {report.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mb-1">{report.issue}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>Code: {report.equipment_code}</span>
                      <span>Dept: {report.department_name}</span>
                      <span>Reported by: {report.reported_by_name}</span>
                      <span>Date: {new Date(report.reported_at).toLocaleString()}</span>
                      {report.resolved_at && (
                        <span>Resolved: {new Date(report.resolved_at).toLocaleString()}</span>
                      )}
                    </div>
                  </div>

                  {report.status !== 'resolved' && (
                    <div className="flex gap-2 flex-shrink-0">
                      {report.status === 'open' && (
                        <button
                          onClick={() => handleStatusUpdate(report.id, 'in_progress')}
                          disabled={updating === report.id}
                          className="px-3 py-2 text-xs font-medium text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg hover:bg-amber-500/20 transition-all disabled:opacity-50"
                        >
                          {updating === report.id ? '...' : 'Start Repair'}
                        </button>
                      )}
                      <button
                        onClick={() => handleStatusUpdate(report.id, 'resolved')}
                        disabled={updating === report.id}
                        className="px-3 py-2 text-xs font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                      >
                        {updating === report.id ? '...' : 'Mark Resolved'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
