'use client';

import { useState, useEffect, useCallback } from 'react';
import AuthGuard from '../../components/AuthGuard';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { api } from '../../lib/api';
import { getStoredUser } from '../../lib/auth';

interface Equipment {
  id: number;
  name: string;
  description: string;
  status: string;
}

interface ChecklistItem {
  equipment_id: number;
  status: 'operational' | 'faulty';
  remarks: string;
}

interface ChecklistLog {
  id: number;
  equipment_id: number;
  equipment_name: string;
  completed_by_name: string;
  status: string;
  remarks: string;
  completed_at: string;
}

export default function DepartmentDashboard() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShift, setSelectedShift] = useState<string>('morning');
  const [checklistItems, setChecklistItems] = useState<Record<number, ChecklistItem>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [existingLogs, setExistingLogs] = useState<ChecklistLog[]>([]);
  const [checklistStats, setChecklistStats] = useState({ completed: 0, total_equipment: 0, completion_percentage: 0 });
  const [departmentName, setDepartmentName] = useState('');

  const user = getStoredUser();
  const departmentId = user?.department_id;

  const fetchEquipment = useCallback(async () => {
    if (!departmentId) return;
    try {
      const data = await api.getDepartment(departmentId);
      setEquipment(data.equipment);
      setDepartmentName(data.department.name);

      const initial: Record<number, ChecklistItem> = {};
      data.equipment.forEach((eq: Equipment) => {
        initial[eq.id] = { equipment_id: eq.id, status: 'operational', remarks: '' };
      });
      setChecklistItems(initial);
    } catch (err) {
      console.error('Failed to fetch equipment:', err);
    } finally {
      setLoading(false);
    }
  }, [departmentId]);

  const fetchChecklist = useCallback(async () => {
    if (!departmentId) return;
    try {
      const data = await api.getChecklist(departmentId, selectedShift);
      setExistingLogs(data.logs);
      setChecklistStats({
        completed: data.completed,
        total_equipment: data.total_equipment,
        completion_percentage: data.completion_percentage,
      });

      // Pre-fill from existing logs
      if (data.logs.length > 0) {
        setChecklistItems(prev => {
          const updated = { ...prev };
          data.logs.forEach((log: ChecklistLog) => {
            if (updated[log.equipment_id]) {
              updated[log.equipment_id] = {
                equipment_id: log.equipment_id,
                status: log.status as 'operational' | 'faulty',
                remarks: log.remarks || '',
              };
            }
          });
          return updated;
        });
      }
    } catch (err) {
      console.error('Failed to fetch checklist:', err);
    }
  }, [departmentId, selectedShift]);

  useEffect(() => {
    fetchEquipment();
  }, [fetchEquipment]);

  useEffect(() => {
    fetchChecklist();
  }, [fetchChecklist]);

  const handleStatusChange = (equipmentId: number, status: 'operational' | 'faulty') => {
    setChecklistItems(prev => ({
      ...prev,
      [equipmentId]: { ...prev[equipmentId], status },
    }));
  };

  const handleRemarksChange = (equipmentId: number, remarks: string) => {
    setChecklistItems(prev => ({
      ...prev,
      [equipmentId]: { ...prev[equipmentId], remarks },
    }));
  };

  const handleSubmit = async () => {
    if (!departmentId) return;
    setSubmitting(true);
    setSubmitMessage('');

    try {
      const items = Object.values(checklistItems);
      await api.submitChecklist({
        items,
        shift: selectedShift,
        department_id: departmentId,
      });
      setSubmitMessage('Checklist submitted successfully!');
      await fetchChecklist();
      await fetchEquipment();
    } catch (err) {
      setSubmitMessage(err instanceof Error ? err.message : 'Failed to submit checklist');
    } finally {
      setSubmitting(false);
      setTimeout(() => setSubmitMessage(''), 5000);
    }
  };

  const shifts = ['morning', 'afternoon', 'night'];
  const shiftLabels: Record<string, string> = {
    morning: '06:00 - 14:00',
    afternoon: '14:00 - 22:00',
    night: '22:00 - 06:00',
  };

  const operationalCount = equipment.filter(e => e.status === 'operational').length;
  const maintenanceCount = equipment.filter(e => e.status === 'under_maintenance').length;

  return (
    <AuthGuard requiredRole="staff">
      <div className="max-w-7xl mx-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-white">{departmentName}</h1>
              <p className="text-slate-400 text-sm mt-1">Equipment checklist and status management</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
              <StatCard title="Total Equipment" value={equipment.length} color="sky" />
              <StatCard title="Operational" value={operationalCount} color="emerald" />
              <StatCard title="Under Maintenance" value={maintenanceCount} color="amber" />
              <StatCard title="Shift Completion" value={`${checklistStats.completion_percentage}%`} color="violet" />
            </div>

            {/* Shift Selector */}
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">Shift Checklist</h2>
                  <p className="text-sm text-slate-400 mt-0.5">Select shift and complete equipment checks</p>
                </div>
                <div className="flex gap-2">
                  {shifts.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedShift(s)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                        selectedShift === s
                          ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/20'
                          : 'bg-slate-700 text-slate-400 hover:text-white hover:bg-slate-600'
                      }`}
                    >
                      <span className="block">{s}</span>
                      <span className="block text-xs opacity-70">{shiftLabels[s]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress */}
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Progress: {checklistStats.completed}/{checklistStats.total_equipment} checked</span>
                  <span className="text-slate-400">{checklistStats.completion_percentage}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${checklistStats.completion_percentage}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Equipment Checklist */}
            <div className="space-y-3 mb-6">
              {equipment.map((eq) => {
                const item = checklistItems[eq.id];
                const existingLog = existingLogs.find(l => l.equipment_id === eq.id);

                return (
                  <div
                    key={eq.id}
                    className={`bg-slate-800/50 border rounded-xl p-5 transition-all ${
                      item?.status === 'faulty'
                        ? 'border-rose-500/30 bg-rose-500/5'
                        : existingLog
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : 'border-slate-700/50'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-medium text-white">{eq.name}</h3>
                          <StatusBadge status={eq.status} size="sm" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{eq.description}</p>
                        {existingLog && (
                          <p className="text-xs text-slate-500 mt-1">
                            Last checked by {existingLog.completed_by_name} at {new Date(existingLog.completed_at).toLocaleTimeString()}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Status Toggle */}
                        <div className="flex gap-1 bg-slate-900/50 rounded-lg p-1">
                          <button
                            onClick={() => handleStatusChange(eq.id, 'operational')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                              item?.status === 'operational'
                                ? 'bg-emerald-600 text-white shadow'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Operational
                          </button>
                          <button
                            onClick={() => handleStatusChange(eq.id, 'faulty')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                              item?.status === 'faulty'
                                ? 'bg-rose-600 text-white shadow'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Faulty
                          </button>
                        </div>

                        {/* Remarks */}
                        <input
                          type="text"
                          placeholder="Remarks..."
                          value={item?.remarks || ''}
                          onChange={(e) => handleRemarksChange(eq.id, e.target.value)}
                          className="w-48 px-3 py-1.5 bg-slate-900/50 border border-slate-600/50 rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Submit */}
            <div className="flex items-center justify-between bg-slate-800/50 border border-slate-700/50 rounded-xl p-5">
              <div>
                {submitMessage && (
                  <p className={`text-sm ${submitMessage.includes('success') ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {submitMessage}
                  </p>
                )}
              </div>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-6 py-2.5 bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-medium rounded-lg transition-all shadow-lg shadow-sky-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    Submitting...
                  </span>
                ) : (
                  `Submit ${selectedShift.charAt(0).toUpperCase() + selectedShift.slice(1)} Checklist`
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </AuthGuard>
  );
}
