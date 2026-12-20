import { formatStatusLabel } from '../utils/dateUtils';

const STEPPER_STAGES = [
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

function getStepperIndex(status) {
  switch (status) {
    case 'SUBMITTED':
    case 'REOPENED':
      return 0;
    case 'ASSIGNED':
      return 1;
    case 'IN_PROGRESS':
    case 'ESCALATED':
      return 2;
    case 'RESOLVED':
      return 3;
    default:
      return 0;
  }
}

export function StatusStepper({ status }) {
  const currentIdx = getStepperIndex(status);

  return (
    <div
      className="mt-3 grid grid-cols-4 gap-1.5"
      aria-label={`Progress: ${formatStatusLabel(status)}`}
    >
      {STEPPER_STAGES.map((stage, idx) => {
        const completed = idx < currentIdx;
        const current = idx === currentIdx;
        return (
          <div key={stage.key} className="space-y-1">
            <div
              className={`h-1.5 rounded-full transition-colors duration-150 ${
                current
                  ? status === 'ESCALATED'
                    ? 'bg-red-600'
                    : 'bg-accent'
                  : completed
                  ? 'bg-navy'
                  : 'bg-slate-200'
              }`}
            />
            <p
              className={`truncate text-[11px] ${
                current
                  ? 'font-semibold text-slate-900'
                  : completed
                  ? 'font-medium text-navy'
                  : 'text-slate-400'
              }`}
            >
              {stage.label}
            </p>
          </div>
        );
      })}
    </div>
  );
}
