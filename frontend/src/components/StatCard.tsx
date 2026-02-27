'use client';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  color?: 'sky' | 'emerald' | 'amber' | 'rose' | 'violet';
}

const colorMap = {
  sky: 'from-sky-500 to-sky-600 shadow-sky-500/20',
  emerald: 'from-emerald-500 to-emerald-600 shadow-emerald-500/20',
  amber: 'from-amber-500 to-amber-600 shadow-amber-500/20',
  rose: 'from-rose-500 to-rose-600 shadow-rose-500/20',
  violet: 'from-violet-500 to-violet-600 shadow-violet-500/20',
};

export default function StatCard({ title, value, subtitle, color = 'sky' }: StatCardProps) {
  return (
    <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-5 hover:border-slate-600/50 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400 mb-1">{title}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${colorMap[color]} shadow-lg flex items-center justify-center`}>
          <div className="w-3 h-3 bg-white/30 rounded-full"></div>
        </div>
      </div>
    </div>
  );
}
