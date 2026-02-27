'use client';

import { useState, useEffect, useCallback } from 'react';
import AuthGuard from '../../../components/AuthGuard';
import StatusBadge from '../../../components/StatusBadge';
import { api } from '../../../lib/api';

interface MaintenanceReport {
  id: number;
  equipment_name: string;
  department_name: string;
  department_code: string;
  issue: string;
  status: string;
  reported_by_name: string;
  reported_at: string;
  resolved_at: string | null;
}

export default function MaintenancePage() {
  const [reports, setReports] = useState<MaintenanceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');
  const [updating, setUpdating] = useState<number | null>(null);

  const fetchReports = useCallback(async () => {
    try {
      const data = await api.getMaintenanceReports(filter || undefined);
      setReports(data.reports);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleStatusUpdate = async (id: number, newStatus: string) => {
    setUpdating(id);
    try {
      await api.updateMaintenanceReport(id, newStatus);
      await fetchReports();
    } catch (err) {
      console.error('Failed to update:', err);
    } finally {
      setUpdating(null);
    }
  };

  return (
    <AuthGuard requiredRole="admin">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Maintenance Reports</h1>
          <p className="text-slate-400 text-sm mt-1">Track and manage equipment maintenance across all departments</p>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6">
          {['', 'open', 'in_progress', 'resolved'].map((f) => (
            <button
              key={f}
              onClick={() => { setFilter(f); setLoading(true); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filter === f
                  ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/20'
                  : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {f === '' ? 'All' : f === 'in_progress' ? 'In Progress' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : reports.length === 0 ? (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-12 text-center">
            <p className="text-slate-400">No maintenance reports found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <div
                key={report.id}
                className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-5 hover:border-slate-600/50 transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-white">{report.equipment_name}</h3>
                      <StatusBadge status={report.status} size="sm" />
                    </div>
                    <p className="text-sm text-slate-300 mb-2">{report.issue}</p>
                    <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                      <span>Department: <span className="text-slate-400">{report.department_name}</span></span>
                      <span>Reported by: <span className="text-slate-400">{report.reported_by_name}</span></span>
                      <span>Date: <span className="text-slate-400">{new Date(report.reported_at).toLocaleString()}</span></span>
                      {report.resolved_at && (
                        <span>Resolved: <span className="text-emerald-400">{new Date(report.resolved_at).toLocaleString()}</span></span>
                      )}
                    </div>
                  </div>

                  {report.status !== 'resolved' && (
                    <div className="flex gap-2">
                      {report.status === 'open' && (
                        <button
                          onClick={() => handleStatusUpdate(report.id, 'in_progress')}
                          disabled={updating === report.id}
                          className="px-3 py-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg text-sm hover:bg-amber-500/20 transition-all disabled:opacity-50"
                        >
                          Start Work
                        </button>
                      )}
                      <button
                        onClick={() => handleStatusUpdate(report.id, 'resolved')}
                        disabled={updating === report.id}
                        className="px-3 py-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-sm hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AuthGuard>
  );
}
