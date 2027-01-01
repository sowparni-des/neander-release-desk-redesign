import { useEffect, useRef } from 'react';
import { releases } from './releases';
import type { Release, Status } from './releases';
import { byUrgency, currentStatus } from './reviews';
import type { Reviews } from './reviews';
import { DateLabel, PriorityLabel, StatusBadge } from './ui';

// What needs you comes first, finished work comes last.
const order: Status[] = ['Pending review', 'Changes requested', 'Draft', 'Approved'];

export interface Filters {
  search: string;
  status: Status | '';
  sort: 'urgent' | 'date';
}

// The search and tab live in the address, so refreshing or going back keeps them.
export function readFilters(route: string): Filters {
  const params = new URLSearchParams(route.split('?')[1]);
  return {
    search: params.get('search') ?? '',
    status: order.find((status) => status === params.get('status')) ?? '',
    sort: params.get('sort') === 'date' ? 'date' : 'urgent',
  };
}

export function listRoute({ search, status, sort }: Filters) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (search) params.set('search', search);
  if (sort === 'date') params.set('sort', sort);
  const query = params.toString();
  return query ? `#/?${query}` : '#/';
}

const sortOptions = [
  { value: 'urgent', label: 'Most urgent' },
  { value: 'date', label: 'Review date' },
] as const;

interface Props {
  reviews: Reviews;
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export function ReleaseList({ reviews, filters, onChange }: Props) {
  const { search, status, sort } = filters;
  const tabs = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const query = search.trim().toLowerCase();
  const matches = releases.filter((item) =>
    [item.title, item.id, item.owner, item.area, item.description].join(' ').toLowerCase().includes(query),
  );
  const groups = order.map((name) => ({
    name,
    items: matches.filter((item) => currentStatus(item, reviews) === name).sort(byUrgency),
  }));
  const visible = groups.filter(({ name, items }) => items.length > 0 && (status === '' || status === name));
  const byDate = visible
    .flatMap(({ items }) => items)
    .sort((a, b) => a.reviewDate.localeCompare(b.reviewDate));
  const visibleCount = byDate.length;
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
          <h1 tabIndex={-1}>Releases</h1>
          <p>{waiting === 0 ? 'Nothing waiting for review' : `${waiting} waiting for review`}</p>
        </header>

      <div className="search">
        <label className="sr-only" htmlFor="search">
          Search releases
        </label>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="M13 13l4 4" />
        </svg>
        <input
          id="search"
          ref={searchInput}
          type="search"
          placeholder="Search title, owner or area"
          value={search}
          onChange={(event) => onChange({ ...filters, search: event.target.value })}
        />
        {search && (
          <button
            type="button"
            className="search-clear"
            aria-label="Clear search"
            // Keep focus in the search box while the mouse is down, so its outline doesn't flicker.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange({ ...filters, search: '' });
              searchInput.current?.focus();
            }}
          >
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Filter by status" ref={tabs}>
          <button
            type="button"
            aria-pressed={status === ''}
            onClick={() => onChange({ ...filters, status: '' })}
          >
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
        <div className="sort" role="group" aria-labelledby="sort-label">
          <span id="sort-label">Sort by</span>
          <div className="switch">
            {sortOptions.map(({ value, label }) => (
              <button
                type="button"
                key={value}
                aria-pressed={sort === value}
                onClick={() => onChange({ ...filters, sort: value })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="sr-only" role="status">
        Showing {visibleCount} of {releases.length} releases
      </p>

      {sort === 'date' && visibleCount > 0 && (
        <section className="group" aria-label="Releases by review date">
          <div className="group-head">
            <ColumnLabels />
          </div>
          <ul>
            {byDate.map((item) => (
              <ReleaseRow key={item.id} release={item} status={currentStatus(item, reviews)} />
            ))}
          </ul>
        </section>
      )}

      {sort === 'urgent' &&
        visible.map(({ name, items }, index) => (
          <section className="group" key={name} aria-labelledby={`group-${name}`}>
            <div className="group-head">
              <h2 id={`group-${name}`} data-status={name}>
                {name} <span>({items.length})</span>
              </h2>
              {index === 0 && <ColumnLabels />}
            </div>
            <ul>
              {items.map((item) => (
                <ReleaseRow key={item.id} release={item} />
              ))}
            </ul>
          </section>
        ))}

      {visibleCount === 0 && (
        <div className="empty">
          <p>
            {search.trim() ? `No releases match “${search.trim()}”` : 'No releases'}
            {status && ` in ${status}`}.
          </p>
          <button
            type="button"
            className="button"
            onClick={() => onChange({ ...filters, search: '', status: '' })}
          >
            Show all releases
          </button>
        </div>
      )}
    </>
  );
}

function ReleaseRow({ release, status }: { release: Release; status?: Status }) {
  return (
    <li className="row">
      <div className="row-main">
        <a href={`#/releases/${release.id}`}>{release.title}</a>
        {status && <StatusBadge status={status} />}
        <p>{release.description}</p>
      </div>
      <PriorityLabel priority={release.priority} />
      <span className="row-owner">{release.owner}</span>
      <span className="row-area">{release.area}</span>
      <span>
        <span className="row-label">Review date </span>
        <DateLabel date={release.reviewDate} />
      </span>
    </li>
  );
}

// Shown once, above the first rows. Narrow screens and screen readers get the labels inside each row.
function ColumnLabels() {
  return (
    <div className="columns" aria-hidden="true">
      <span>Priority</span>
      <span>Owner</span>
      <span>Area</span>
      <span>Review date</span>
    </div>
  );
}
