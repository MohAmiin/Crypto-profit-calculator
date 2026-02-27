const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// Auth
export async function login(username: string, password: string) {
  return apiRequest<{
    token: string;
    user: User;
  }>('/auth/login', { method: 'POST', body: { username, password } });
}

export async function getMe(token: string) {
  return apiRequest<{ user: User }>('/auth/me', { token });
}

// Departments
export async function getDepartments(token: string) {
  return apiRequest<{ departments: Department[] }>('/departments', { token });
}

export async function getDepartment(token: string, id: number) {
  return apiRequest<{ department: Department }>(`/departments/${id}`, { token });
}

export async function getDepartmentEquipment(token: string, departmentId: number, shift: string) {
  return apiRequest<{ equipment: Equipment[] }>(
    `/departments/${departmentId}/equipment?shift=${shift}`,
    { token }
  );
}

// Checklists
export async function submitChecklist(
  token: string,
  data: { items: ChecklistItem[]; shift: string; department_id: number }
) {
  return apiRequest<{ message: string; items_processed: number }>(
    '/checklists/submit',
    { method: 'POST', body: data, token }
  );
}

export async function getChecklistLogs(token: string, departmentId: number, shift?: string) {
  const params = shift ? `?shift=${shift}` : '';
  return apiRequest<{ logs: ChecklistLog[] }>(`/checklists/${departmentId}${params}`, { token });
}

// Maintenance
export async function getMaintenanceReports(token: string, status?: string) {
  const params = status ? `?status=${status}` : '';
  return apiRequest<{ reports: MaintenanceReport[] }>(`/maintenance${params}`, { token });
}

export async function updateMaintenanceStatus(token: string, id: number, status: string) {
  return apiRequest<{ message: string }>(`/maintenance/${id}`, {
    method: 'PATCH',
    body: { status },
    token,
  });
}

// Admin
export async function getAdminStats(token: string) {
  return apiRequest<{
    overview: AdminOverview;
    departments: DepartmentStat[];
  }>('/admin/stats', { token });
}

export async function resetShift(token: string, department_id: number, shift: string) {
  return apiRequest<{ message: string; records_deleted: number }>(
    '/admin/reset-shift',
    { method: 'POST', body: { department_id, shift }, token }
  );
}

// Types
export interface User {
  id: number;
  username: string;
  full_name: string;
  role: 'admin' | 'staff';
  department_id: number | null;
  department_name: string | null;
  department_code: string | null;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description: string;
  equipment_count: number;
  operational_count: number;
  maintenance_count: number;
}

export interface Equipment {
  id: number;
  name: string;
  code: string;
  department_id: number;
  status: 'operational' | 'under_maintenance' | 'decommissioned';
  last_check_status: string | null;
  last_check_remarks: string | null;
  last_checked_by: string | null;
  last_checked_at: string | null;
}

export interface ChecklistItem {
  equipment_id: number;
  status: 'operational' | 'faulty';
  remarks?: string;
}

export interface ChecklistLog {
  id: number;
  equipment_id: number;
  equipment_name: string;
  equipment_code: string;
  completed_by_name: string;
  shift: string;
  status: string;
  remarks: string | null;
  completed_at: string;
}

export interface MaintenanceReport {
  id: number;
  equipment_id: number;
  equipment_name: string;
  equipment_code: string;
  department_name: string;
  department_code: string;
  reported_by_name: string;
  issue: string;
  status: 'open' | 'in_progress' | 'resolved';
  reported_at: string;
  resolved_at: string | null;
}

export interface AdminOverview {
  total_departments: number;
  total_equipment: number;
  operational_equipment: number;
  maintenance_equipment: number;
  completed_today: number;
  pending_today: number;
  open_maintenance: number;
  in_progress_maintenance: number;
}

export interface DepartmentStat {
  id: number;
  name: string;
  code: string;
  total_equipment: number;
  operational: number;
  under_maintenance: number;
  checked_today: number;
  completion_percentage: number;
}
