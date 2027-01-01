import type { Decision, Release, Status } from './releases';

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
  return <span className="priority" data-priority={priority}>{priority}<span className="row-label"> priority</span></span>;
}

const iconPaths: Record<Decision, string> = {
  Approved: 'M5.8 10.4l2.8 2.8 5.6-6',
  'Changes requested': 'M10 5.2v5.8M10 14.3v.2',
  'Pending review': 'M8.2 5.6L5.4 8.4l2.8 2.8M5.6 8.4h5.6a2.9 2.9 0 010 5.8H8.6',
};

export function DecisionIcon({ decision }: { decision: Decision }) {
  return (
    <svg className="decision-icon" data-decision={decision} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="10" />
      <path d={iconPaths[decision]} />
    </svg>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map((word) => word[0]).join('');
  return <span className="avatar" data-you={name === 'You' || undefined} aria-hidden="true">{initials}</span>;
}
