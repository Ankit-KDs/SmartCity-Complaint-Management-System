import { useMemo } from 'react';
import { RelativeTime } from './RelativeTime';
import { formatStatusLabel } from '../utils/dateUtils';

const DOT_COLOR = {
  SUBMITTED: 'bg-slate-500',
  ASSIGNED: 'bg-sky-600',
  IN_PROGRESS: 'bg-amber-600',
  RESOLVED: 'bg-emerald-600',
  ESCALATED: 'bg-red-600',
  REOPENED: 'bg-orange-600',
};

function isEscalationEntry(entry) {
  return (
    entry.newStatus === 'ESCALATED' ||
    (entry.oldStatus === entry.newStatus &&
      entry.remarks?.toLowerCase().includes('escalat'))
  );
}

export function Timeline({ history = [], showChangedBy = true }) {
  const ordered = useMemo(() => {
    return [...history].sort(
      (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
    );
  }, [history]);

  if (ordered.length === 0) {
    return (
      <p className="py-4 text-center text-[13px] text-slate-500">
        No status updates recorded yet.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 before:absolute before:bottom-3 before:left-[9px] before:top-3 before:w-px before:bg-bordergray">
      {ordered.map((entry, idx) => {
        const escalation = isEscalationEntry(entry);
        const dotClass = escalation
          ? 'bg-amber-600'
          : DOT_COLOR[entry.newStatus] || 'bg-slate-500';
        const statusTitle = escalation
          ? 'SLA Escalated'
          : formatStatusLabel(entry.newStatus);

        return (
          <li key={`${entry.changedAt}-${idx}`} className="relative pl-7">
            <span
              className={`absolute left-1 top-2.5 h-3 w-3 rounded-full border-2 border-white ${dotClass}`}
              aria-hidden="true"
            />
            <div
              className={`rounded-lg border p-3.5 text-sm ${
                escalation
                  ? 'border-amber-200 bg-amber-50/70'
                  : 'border-bordergray bg-canvas/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-semibold ${
                    escalation ? 'text-amber-900' : 'text-slate-900'
                  }`}
                >
                  {statusTitle}
                </span>
                <RelativeTime
                  date={entry.changedAt}
                  className="text-xs text-slate-500"
                />
              </div>

              {entry.remarks && (
                <p
                  className={`mt-1 text-[13px] ${
                    escalation ? 'text-amber-900' : 'text-slate-700'
                  }`}
                >
                  {entry.remarks}
                </p>
              )}

              {showChangedBy && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Updated by{' '}
                  <span className="font-medium text-slate-700">
                    {entry.changedBy || 'System'}
                  </span>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
