const STATUS_CONFIG = {
  SUBMITTED: {
    label: 'Submitted',
    pill: 'border-slate-200 bg-slate-100 text-slate-700',
    dot: 'bg-slate-500',
  },
  ASSIGNED: {
    label: 'Assigned',
    pill: 'border-sky-200 bg-sky-50 text-sky-800',
    dot: 'bg-sky-600',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-600',
  },
  RESOLVED: {
    label: 'Resolved',
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-600',
  },
  ESCALATED: {
    label: 'Escalated',
    pill: 'border-red-200 bg-red-50 text-red-700',
    dot: 'bg-red-600',
  },
  REOPENED: {
    label: 'Reopened',
    pill: 'border-orange-200 bg-orange-50 text-orange-800',
    dot: 'bg-orange-600',
  },
};

export function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    pill: 'border-slate-200 bg-slate-100 text-slate-700',
    dot: 'bg-slate-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
