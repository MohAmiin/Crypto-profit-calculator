'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  getDepartmentEquipment,
  submitChecklist,
  getChecklistLogs,
  type Equipment,
  type ChecklistItem,
  type ChecklistLog,
} from '../lib/api';

interface Props {
  departmentId: number;
  departmentName: string;
  isAdmin?: boolean;
}

type Shift = 'morning' | 'afternoon' | 'night';

interface EquipmentState {
  status: 'operational' | 'faulty' | null;
  remarks: string;
}

export default function EquipmentChecklist({ departmentId, departmentName, isAdmin }: Props) {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [logs, setLogs] = useState<ChecklistLog[]>([]);
  const [shift, setShift] = useState<Shift>('morning');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [equipStates, setEquipStates] = useState<Record<number, EquipmentState>>({});
  const [showLogs, setShowLogs] = useState(false);

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem('airport_token');
    if (!token || !departmentId) return;
    setLoading(true);
    try {
      const [equipData, logData] = await Promise.all([
        getDepartmentEquipment(token, departmentId, shift),
        getChecklistLogs(token, departmentId, shift),
      ]);
      setEquipment(equipData.equipment);
      setLogs(logData.logs);

      // Initialize states from existing checks
      const states: Record<number, EquipmentState> = {};
      equipData.equipment.forEach((e) => {
        if (e.last_check_status) {
          states[e.id] = {
            status: e.last_check_status as 'operational' | 'faulty',
            remarks: e.last_check_remarks || '',
          };
        }
      });
      setEquipStates(states);
      setSubmitted(false);
    } catch (err) {
      console.error('Failed to fetch equipment:', err);
    } finally {
      setLoading(false);
    }
  }, [departmentId, shift]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateEquipState = (id: number, field: keyof EquipmentState, value: string | null) => {
    setEquipStates((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        status: prev[id]?.status || null,
        remarks: prev[id]?.remarks || '',
        [field]: value,
      },
    }));
  };

  const handleSubmit = async () => {
    const token = localStorage.getItem('airport_token');
    if (!token) return;

    const items: ChecklistItem[] = [];
    for (const equip of equipment) {
      const state = equipStates[equip.id];
      if (state?.status) {
        items.push({
          equipment_id: equip.id,
          status: state.status,
          remarks: state.remarks || undefined,
        });
      }
    }

    if (items.length === 0) {
      alert('Please check at least one equipment item before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await submitChecklist(token, {
        items,
        shift,
        department_id: departmentId,
      });
      setSubmitted(true);
      await fetchData();
    } catch (err) {
      console.error('Submit failed:', err);
      alert('Failed to submit checklist. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const allChecked = equipment.every((e) => equipStates[e.id]?.status);
  const checkedCount = equipment.filter((e) => equipStates[e.id]?.status || e.last_check_status).length;
  const completionPct = equipment.length > 0 ? Math.round((checkedCount / equipment.length) * 100) : 0;

  const shiftColors: Record<Shift, string> = {
    morning: 'from-amber-500 to-orange-500',
    afternoon: 'from-cyan-500 to-blue-500',
    night: 'from-indigo-500 to-purple-500',
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">{departmentName || 'Department'}</h1>
          <p className="text-slate-400 text-sm mt-1">Equipment checklist &middot; {equipment.length} items</p>
        </div>
        <button
          onClick={() => setShowLogs(!showLogs)}
          className="px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 border border-slate-700 rounded-xl hover:text-white hover:border-slate-600 transition-all"
        >
          {showLogs ? 'Show Checklist' : 'View Shift Logs'}
        </button>
      </div>

      {/* Shift Selector */}
      <div className="flex gap-2 mb-6">
        {(['morning', 'afternoon', 'night'] as Shift[]).map((s) => (
          <button
            key={s}
            onClick={() => setShift(s)}
            className={`flex-1 sm:flex-none px-5 py-2.5 text-sm font-medium rounded-xl border transition-all capitalize ${
              shift === s
                ? `bg-gradient-to-r ${shiftColors[s]} text-white border-transparent shadow-lg`
                : 'text-slate-400 border-slate-700 hover:text-white hover:border-slate-600'
            }`}
          >
            {s === 'morning' ? '☀️' : s === 'afternoon' ? '🌤️' : '🌙'} {s}
          </button>
        ))}
      </div>

      {/* Progress Bar */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-slate-400">Shift Completion</span>
          <span className="text-white font-medium">{checkedCount}/{equipment.length} ({completionPct}%)</span>
        </div>
        <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${shiftColors[shift]}`}
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : showLogs ? (
        /* Shift Logs View */
        <div className="space-y-3">
          {logs.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-slate-500">No logs for this shift today</p>
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="bg-slate-900/50 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{log.equipment_name}</p>
                    <p className="text-xs text-slate-500">{log.equipment_code}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-xs font-medium rounded-full border ${
                      log.status === 'operational'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
                {log.remarks && <p className="text-sm text-slate-400 mt-2">{log.remarks}</p>}
                <div className="flex gap-4 text-xs text-slate-500 mt-2">
                  <span>By: {log.completed_by_name}</span>
                  <span>{new Date(log.completed_at).toLocaleString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Equipment Checklist */
        <>
          <div className="space-y-3 mb-6">
            {equipment.map((equip) => {
              const state = equipStates[equip.id];
              const isChecked = state?.status || equip.last_check_status;
              const currentStatus = state?.status || equip.last_check_status;

              return (
                <div
                  key={equip.id}
                  className={`bg-slate-900/50 border rounded-xl p-5 transition-all ${
                    currentStatus === 'operational'
                      ? 'border-emerald-500/30'
                      : currentStatus === 'faulty'
                      ? 'border-red-500/30'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    {/* Equipment Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-3 h-3 rounded-full flex-shrink-0 ${
                            equip.status === 'operational'
                              ? 'bg-emerald-500 shadow-lg shadow-emerald-500/30'
                              : equip.status === 'under_maintenance'
                              ? 'bg-red-500 shadow-lg shadow-red-500/30'
                              : 'bg-amber-500 shadow-lg shadow-amber-500/30'
                          }`}
                        />
                        <div className="min-w-0">
                          <h3 className="text-white font-medium truncate">{equip.name}</h3>
                          <p className="text-xs text-slate-500">{equip.code}</p>
                        </div>
                      </div>
                      {equip.last_checked_by && (
                        <p className="text-xs text-slate-600 mt-1 ml-6">
                          Last checked by {equip.last_checked_by} at{' '}
                          {equip.last_checked_at ? new Date(equip.last_checked_at).toLocaleTimeString() : ''}
                        </p>
                      )}
                    </div>

                    {/* Status Buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => updateEquipState(equip.id, 'status', 'operational')}
                        className={`px-4 py-2 text-xs font-medium rounded-lg border transition-all ${
                          currentStatus === 'operational'
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : 'text-slate-400 border-slate-700 hover:text-emerald-400 hover:border-emerald-500/30'
                        }`}
                      >
                        Operational
                      </button>
                      <button
                        onClick={() => updateEquipState(equip.id, 'status', 'faulty')}
                        className={`px-4 py-2 text-xs font-medium rounded-lg border transition-all ${
                          currentStatus === 'faulty'
                            ? 'bg-red-500/20 text-red-400 border-red-500/30'
                            : 'text-slate-400 border-slate-700 hover:text-red-400 hover:border-red-500/30'
                        }`}
                      >
                        Faulty
                      </button>
                    </div>
                  </div>

                  {/* Remarks (show when faulty or when there are existing remarks) */}
                  {(currentStatus === 'faulty' || state?.remarks) && (
                    <div className="mt-3 ml-0 sm:ml-6">
                      <input
                        type="text"
                        value={state?.remarks || ''}
                        onChange={(e) => updateEquipState(equip.id, 'remarks', e.target.value)}
                        placeholder="Add remarks about the issue..."
                        className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50 focus:border-cyan-500/50"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Submit Button */}
          {!isAdmin && (
            <div className="sticky bottom-4">
              <button
                onClick={handleSubmit}
                disabled={submitting || submitted}
                className={`w-full py-4 px-6 text-sm font-semibold rounded-xl transition-all shadow-lg ${
                  submitted
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 cursor-default'
                    : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 shadow-cyan-500/20'
                }`}
              >
                {submitting
                  ? 'Submitting...'
                  : submitted
                  ? 'Checklist Submitted Successfully'
                  : `Submit ${shift.charAt(0).toUpperCase() + shift.slice(1)} Shift Checklist`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
