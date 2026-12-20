import { Clock } from 'lucide-react';
import { formatFullDate, formatSlaRemaining } from '../utils/dateUtils';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

export function SlaChip({ slaDeadline, status }) {
  if (!slaDeadline) return null;

  if (status === 'RESOLVED') {
    return (
      <span
        title={formatFullDate(slaDeadline)}
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
      >
        <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>Resolved</span>
      </span>
    );
  }

  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  const sla = formatSlaRemaining(slaDeadline, status);

  let toneClass = 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (sla.overdue) {
    toneClass = 'border-red-200 bg-red-50 text-red-700';
  } else if (diffMs <= SIX_HOURS_MS) {
    toneClass = 'border-amber-200 bg-amber-50 text-amber-800';
  }

  return (
    <span
      title={formatFullDate(slaDeadline)}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneClass}`}
    >
      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
      <span>{sla.text}</span>
    </span>
  );
}
