'use client';

import { useEffect, useState } from 'react';
import AppShell from '../../../components/AppShell';
import { getChecklistLogs, type ChecklistLog, type User } from '../../../lib/api';

type Shift = 'morning' | 'afternoon' | 'night';

export default function DepartmentLogsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [logs, setLogs] = useState<ChecklistLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [shift, setShift] = useState<Shift | ''>('');

  useEffect(() => {
    const userData = localStorage.getItem('airport_user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  useEffect(() => {
    if (!user?.department_id) return;
    const token = localStorage.getItem('airport_token');
    if (!token) return;

    setLoading(true);
    getChecklistLogs(token, user.department_id, shift || undefined)
      .then((data) => setLogs(data.logs))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user, shift]);

  return (
    <AppShell requiredRole="staff">
      <div className="max-w-5xl mx-auto pt-8 lg:pt-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Shift Logs</h1>
            <p className="text-slate-400 text-sm mt-1">
              {user?.department_name} &middot; Today&apos;s checklist activity
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { value: '', label: 'All Shifts' },
              { value: 'morning', label: '☀️ Morning' },
              { value: 'afternoon', label: '🌤️ Afternoon' },
              { value: 'night', label: '🌙 Night' },
            ].map((s) => (
              <button
                key={s.value}
                onClick={() => setShift(s.value as Shift | '')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                  shift === s.value
                    ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                    : 'text-slate-400 border-slate-700 hover:text-white hover:border-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-500 text-lg">No logs found for today</p>
            <p className="text-slate-600 text-sm mt-1">Complete a shift checklist to see logs here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Equipment</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Shift</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Checked By</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Time</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/30 transition-colors">
                    <td className="py-3 px-4">
                      <p className="text-sm text-white font-medium">{log.equipment_name}</p>
                      <p className="text-xs text-slate-500">{log.equipment_code}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-1 text-xs font-medium rounded-full border ${
                          log.status === 'operational'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-slate-300 capitalize">{log.shift}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-slate-300">{log.completed_by_name}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-slate-400">
                        {new Date(log.completed_at).toLocaleTimeString()}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-slate-400">{log.remarks || '—'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
