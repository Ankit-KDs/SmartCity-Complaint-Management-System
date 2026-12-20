import { formatFullDate, formatRelativeTime } from '../utils/dateUtils';

export function RelativeTime({ date, className = '' }) {
  if (!date) return null;
  const full = formatFullDate(date);
  const rel = formatRelativeTime(date);

  return (
    <time dateTime={new Date(date).toISOString()} title={full} className={className}>
      {rel}
    </time>
  );
}
