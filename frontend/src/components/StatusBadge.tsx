'use client';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const normalized = status.toLowerCase().replace(/\s+/g, '_');

  const styles: Record<string, string> = {
    operational: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    faulty: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    under_maintenance: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    open: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    in_progress: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    resolved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  };

  const labels: Record<string, string> = {
    operational: 'Operational',
    faulty: 'Faulty',
    under_maintenance: 'Under Maintenance',
    pending: 'Pending',
    open: 'Open',
    in_progress: 'In Progress',
    resolved: 'Resolved',
  };

  const dots: Record<string, string> = {
    operational: 'bg-emerald-400',
    faulty: 'bg-rose-400',
    under_maintenance: 'bg-amber-400',
    pending: 'bg-amber-400',
    open: 'bg-rose-400',
    in_progress: 'bg-amber-400',
    resolved: 'bg-emerald-400',
  };

  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${sizeClasses} ${styles[normalized] || styles.pending}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dots[normalized] || dots.pending}`}></span>
      {labels[normalized] || status}
    </span>
  );
}
