import type { Release, Status } from './releases';

// Sample dates are calendar days, so they are read as UTC. Anything you post has
// a real time, so it is shown in your own time zone.
const dayFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const momentFormatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

export function DateLabel({ date }: { date: string }) {
  const value = new Date(date);
  const isMoment = date.includes('T');
  const isToday = isMoment && value.toDateString() === new Date().toDateString();
  const label = isToday ? 'Today' : (isMoment ? momentFormatter : dayFormatter).format(value);
  return <time dateTime={date}>{label}</time>;
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className="badge" data-status={status}>{status}</span>;
}

export function PriorityLabel({ priority }: { priority: Release['priority'] }) {
  return <span className="priority" data-priority={priority}>{priority} priority</span>;
}
