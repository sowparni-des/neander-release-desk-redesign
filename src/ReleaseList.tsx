import { useEffect, useRef } from 'react';
import { releases } from './releases';
import type { Release, Status } from './releases';
import { byUrgency, currentStatus } from './reviews';
import type { Reviews } from './reviews';
import { DateLabel, PriorityLabel } from './ui';

// What needs you comes first, finished work comes last.
const order: Status[] = ['Pending review', 'Changes requested', 'Draft', 'Approved'];

export interface Filters {
  search: string;
  status: Status | '';
}

// The search and tab live in the address, so refreshing or going back keeps them.
export function readFilters(route: string): Filters {
  const params = new URLSearchParams(route.split('?')[1]);
  return {
    search: params.get('search') ?? '',
    status: order.find((status) => status === params.get('status')) ?? '',
  };
}

export function listRoute({ search, status }: Filters) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  const query = params.toString();
  return query ? `#/?${query}` : '#/';
}

interface Props {
  reviews: Reviews;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export function ReleaseList({ reviews, filters, onChange }: Props) {
  const { search, status } = filters;
  const tabs = useRef<HTMLDivElement>(null);
  const query = search.trim().toLowerCase();
  const matches = releases.filter((item) =>
    [item.title, item.id, item.owner, item.area, item.description].join(' ').toLowerCase().includes(query));
  const groups = order.map((name) => ({
    name,
    items: matches.filter((item) => currentStatus(item, reviews) === name).sort(byUrgency),
  }));
  const visible = groups.filter(({ name, items }) => items.length > 0 && (status === '' || status === name));
  const visibleCount = visible.reduce((total, { items }) => total + items.length, 0);
  const waiting = releases.filter((item) => currentStatus(item, reviews) === 'Pending review').length;

  useEffect(() => {
    // On narrow screens the tabs scroll sideways. Keep the selected one in view.
    const row = tabs.current;
    const selected = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && selected) row.scrollLeft = selected.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2;
  }, [status]);

  return (
    <>
      <header className="list-header">
        <div>
          <h1 tabIndex={-1}>Releases</h1>
          <p>
            {waiting === 0 && 'Nothing is waiting for review.'}
            {waiting === 1 && '1 release is waiting for review.'}
            {waiting > 1 && `${waiting} releases are waiting for review.`}
          </p>
        </div>
        <label className="search">
          <span className="sr-only">Search releases</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4 4" />
          </svg>
          <input
            type="search"
            placeholder="Search title, owner or area"
            value={search}
            onChange={(event) => onChange({ ...filters, search: event.target.value })}
          />
        </label>
      </header>

      <div className="tabs" role="group" aria-label="Filter by status" ref={tabs}>
        <button type="button" aria-pressed={status === ''} onClick={() => onChange({ ...filters, status: '' })}>
          All <span>{matches.length}</span>
        </button>
        {groups.map(({ name, items }) => (
          <button
            type="button"
            key={name}
            aria-pressed={status === name}
            onClick={() => onChange({ ...filters, status: name })}
          >
            {name} <span>{items.length}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" role="status">Showing {visibleCount} of {releases.length} releases</p>

      {visible.map(({ name, items }) => (
        <section className="group" key={name} aria-labelledby={`group-${name}`}>
          <h2 id={`group-${name}`} className={status ? 'sr-only' : undefined} data-status={name}>{name}</h2>
          <ul>
            {items.map((item) => <ReleaseRow key={item.id} release={item} />)}
          </ul>
        </section>
      ))}

      {visibleCount === 0 && (
        <div className="empty">
          <p>
            {search.trim() ? `No releases match “${search.trim()}”` : 'No releases'}
            {status && ` in ${status}`}.
          </p>
          <button type="button" className="button" onClick={() => onChange({ search: '', status: '' })}>
            Show all releases
          </button>
        </div>
      )}
    </>
  );
}

function ReleaseRow({ release }: { release: Release }) {
  return (
    <li className="row">
      <div className="row-main">
        <a href={`#/releases/${release.id}`}>{release.title}</a>
        <p>{release.description}</p>
      </div>
      <PriorityLabel priority={release.priority} />
      <span className="row-owner">{release.owner}<span className="row-area">{release.area}</span></span>
      <span className="row-date">Review <DateLabel date={release.reviewDate} /></span>
    </li>
  );
}
