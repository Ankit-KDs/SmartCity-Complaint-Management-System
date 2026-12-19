const PRIORITY_STYLES = {
  LOW: 'border-slate-300 bg-slate-100 text-slate-700',
  MEDIUM: 'border-blue-300 bg-blue-50 text-blue-800',
  HIGH: 'border-amber-300 bg-amber-50 text-amber-800',
  CRITICAL: 'border-red-300 bg-red-50 text-red-800',
};

const PRIORITY_LABELS = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.MEDIUM;
  const label = PRIORITY_LABELS[priority] || priority;

  return (
    <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${style}`}>
      {label}
    </span>
  );
}
