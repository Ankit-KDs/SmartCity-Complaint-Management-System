const STATUS_STYLES = {
  SUBMITTED: 'border-slate-300 bg-slate-100 text-slate-700',
  ASSIGNED: 'border-blue-300 bg-blue-50 text-blue-800',
  IN_PROGRESS: 'border-amber-300 bg-amber-50 text-amber-800',
  RESOLVED: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  ESCALATED: 'border-red-300 bg-red-50 text-red-800',
  REOPENED: 'border-amber-400 bg-amber-100 text-amber-900',
};

const STATUS_LABELS = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  ESCALATED: 'Escalated',
  REOPENED: 'Reopened',
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.SUBMITTED;
  const label = STATUS_LABELS[status] || status;

  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${style}`}>
      {label}
    </span>
  );
}
