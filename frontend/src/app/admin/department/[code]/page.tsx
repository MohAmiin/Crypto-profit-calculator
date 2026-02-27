'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import AuthGuard from '../../../../components/AuthGuard';
import StatusBadge from '../../../../components/StatusBadge';
import StatCard from '../../../../components/StatCard';
import { api } from '../../../../lib/api';

interface Equipment {
  id: number;
  name: string;
  description: string;
  status: string;
  checks_today: number;
}

interface Department {
  id: number;
  name: string;
  code: string;
  description: string;
}

interface ChecklistLog {
  id: number;
  equipment_name: string;
  completed_by_name: string;
  status: string;
  remarks: string;
  completed_at: string;
}

export default function AdminDepartmentPage() {
  const params = useParams();
  const code = (params.code as string).toUpperCase();

  const [department, setDepartment] = useState<Department | null>(null);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShift, setSelectedShift] = useState<string>('morning');
  const [checklistLogs, setChecklistLogs] = useState<ChecklistLog[]>([]);
  const [checklistStats, setChecklistStats] = useState({ completed: 0, total_equipment: 0, completion_percentage: 0 });
  const [resetting, setResetting] = useState(false);

  const fetchDepartment = useCallback(async () => {
    try {
      const depts = await api.getDepartments();
      const dept = depts.departments.find((d: Department) => d.code === code);
      if (dept) {
        setDepartment(dept);
        const detail = await api.getDepartment(dept.id);
        setEquipment(detail.equipment);
      }
    } catch (err) {
      console.error('Failed to fetch department:', err);
    } finally {
      setLoading(false);
    }
  }, [code]);

  const fetchChecklist = useCallback(async () => {
    if (!department) return;
    try {
      const data = await api.getChecklist(department.id, selectedShift);
      setChecklistLogs(data.logs);
      setChecklistStats({
        completed: data.completed,
        total_equipment: data.total_equipment,
        completion_percentage: data.completion_percentage,
      });
    } catch (err) {
      console.error('Failed to fetch checklist:', err);
    }
  }, [department, selectedShift]);

  useEffect(() => {
    fetchDepartment();
  }, [fetchDepartment]);

  useEffect(() => {
    fetchChecklist();
  }, [fetchChecklist]);

  const handleResetShift = async () => {
    if (!department) return;
    if (!confirm(`Reset ${selectedShift} shift checklist for ${department.name}?`)) return;
    setResetting(true);
    try {
      await api.resetShift(department.id, selectedShift);
      await fetchChecklist();
    } catch (err) {
      console.error('Failed to reset:', err);
    } finally {
      setResetting(false);
    }
  };

  const shifts = ['morning', 'afternoon', 'night'];

  return (
    <AuthGuard requiredRole="admin">
      <div className="max-w-7xl mx-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : !department ? (
          <p className="text-slate-400">Department not found</p>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-white">{department.name}</h1>
              <p className="text-slate-400 text-sm mt-1">{department.description}</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <StatCard title="Total Equipment" value={equipment.length} color="sky" />
              <StatCard
                title="Operational"
                value={equipment.filter(e => e.status === 'operational').length}
                color="emerald"
              />
              <StatCard
                title="Under Maintenance"
                value={equipment.filter(e => e.status === 'under_maintenance').length}
                color="amber"
              />
            </div>

            {/* Equipment List */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-white mb-4">Equipment Status</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {equipment.map((eq) => (
                  <div
                    key={eq.id}
                    className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 hover:border-slate-600/50 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-medium text-white">{eq.name}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{eq.description}</p>
                      </div>
                      <StatusBadge status={eq.status} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shift Checklist Logs */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <h2 className="text-lg font-semibold text-white">Shift Checklist Logs</h2>
                <div className="flex items-center gap-3">
                  <div className="flex gap-1 bg-slate-800 rounded-lg p-1">
                    {shifts.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSelectedShift(s)}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all capitalize ${
                          selectedShift === s
                            ? 'bg-sky-600 text-white shadow'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleResetShift}
                    disabled={resetting}
                    className="px-3 py-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg text-sm hover:bg-rose-500/20 transition-all disabled:opacity-50"
                  >
                    {resetting ? 'Resetting...' : 'Reset Shift'}
                  </button>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Completion: {checklistStats.completed}/{checklistStats.total_equipment}</span>
                  <span className="text-slate-400">{checklistStats.completion_percentage}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${checklistStats.completion_percentage}%` }}
                  ></div>
                </div>
              </div>

              {checklistLogs.length === 0 ? (
                <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-8 text-center">
                  <p className="text-slate-500 text-sm">No checklist entries for this shift today</p>
                </div>
              ) : (
                <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-700/50">
                        <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Equipment</th>
                        <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Status</th>
                        <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Operator</th>
                        <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Remarks</th>
                        <th className="text-left text-xs font-medium text-slate-400 px-5 py-3">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {checklistLogs.map((log) => (
                        <tr key={log.id} className="border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors">
                          <td className="px-5 py-3 text-sm text-white">{log.equipment_name}</td>
                          <td className="px-5 py-3"><StatusBadge status={log.status} size="sm" /></td>
                          <td className="px-5 py-3 text-sm text-slate-400">{log.completed_by_name}</td>
                          <td className="px-5 py-3 text-sm text-slate-400">{log.remarks || '—'}</td>
                          <td className="px-5 py-3 text-xs text-slate-500">{new Date(log.completed_at).toLocaleTimeString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
