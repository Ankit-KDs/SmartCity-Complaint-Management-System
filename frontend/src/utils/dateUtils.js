export function formatFullDate(dateInput) {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTodayDate() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateInput, now = Date.now()) {
  if (!dateInput) return '';
  const target = new Date(dateInput).getTime();
  if (Number.isNaN(target)) return '';

  const diffSeconds = Math.max(0, Math.floor((now - target) / 1000));
  if (diffSeconds < 5) return 'just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;

  return new Date(target).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatSlaRemaining(slaDeadline, status, now = Date.now()) {
  if (!slaDeadline) return { text: 'No SLA', overdue: false };
  if (status === 'RESOLVED') return { text: 'Resolved', overdue: false };

  const diffMs = new Date(slaDeadline).getTime() - now;
  const absMinutes = Math.floor(Math.abs(diffMs) / 60000);
  const hours = Math.floor(absMinutes / 60);
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;

  let durationLabel;
  if (days > 0) {
    durationLabel = remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  } else if (hours > 0) {
    durationLabel = `${hours}h`;
  } else {
    durationLabel = `${Math.max(1, absMinutes)}m`;
  }

  if (diffMs < 0) {
    return { text: `Overdue by ${durationLabel}`, overdue: true };
  }
  return { text: `Due in ${durationLabel}`, overdue: false };
}

export function formatStatusLabel(status) {
  switch (status) {
    case 'SUBMITTED':
      return 'Submitted';
    case 'ASSIGNED':
      return 'Assigned';
    case 'IN_PROGRESS':
      return 'In progress';
    case 'RESOLVED':
      return 'Resolved';
    case 'ESCALATED':
      return 'Escalated';
    case 'REOPENED':
      return 'Reopened';
    default:
      return status;
  }
}
