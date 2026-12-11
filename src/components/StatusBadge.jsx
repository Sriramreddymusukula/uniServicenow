import { AlertTriangle, CheckCircle2, Clock, Send, UserCheck } from 'lucide-react';

const STATUS_STYLES = {
  Submitted: {
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    Icon: Send,
  },
  Assigned: {
    bg: 'bg-blue-50 text-blue-800 border-blue-200',
    Icon: UserCheck,
  },
  'In Progress': {
    bg: 'bg-teal-50 text-teal-800 border-teal-200',
    Icon: Clock,
  },
  Resolved: {
    bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status, size = 'md' }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Submitted;
  const Icon = style.Icon;
  const sizeClass =
    size === 'sm' ? 'px-2.5 py-0.5 text-xs gap-1' : 'px-3 py-1 text-xs font-medium gap-1.5';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium whitespace-nowrap ${style.bg} ${sizeClass}`}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{status}</span>
    </span>
  );
}

const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  High: 'bg-rose-50 text-rose-800 border-rose-300',
  Urgent: 'bg-rose-100 text-rose-900 border-rose-400',
};

export function UrgencyBadge({ urgency }) {
  const classes = PRIORITY_STYLES[urgency] || PRIORITY_STYLES.Medium;
  const isHigh = urgency === 'High' || urgency === 'Urgent';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {isHigh && <AlertTriangle className="h-3 w-3" />}
      <span>{urgency} Priority</span>
    </span>
  );
}
